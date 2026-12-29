package com.healthyquest.rpg

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.widget.Toast
import androidx.core.content.FileProvider
import androidx.core.content.pm.PackageInfoCompat
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

object AppUpdater {
    private const val API = "https://api.github.com/repos/Gabriel-Barboza/healthy-quest-rpg/releases/tags/latest-apk"
    private const val DIRECT_APK = "https://github.com/Gabriel-Barboza/healthy-quest-rpg/releases/latest/download/HealthyQuestRPG.apk"
    private val BUILD_CODE_RX = Regex("BUILD_CODE=(\\d+)")
    private val VERSION_RX = Regex("VERSION=([0-9.]+)")

    fun versionName(ctx: Context): String = try {
        ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName ?: "?"
    } catch (_: Exception) {
        "?"
    }

    fun versionCode(ctx: Context): Long = try {
        val info = ctx.packageManager.getPackageInfo(ctx.packageName, 0)
        PackageInfoCompat.getLongVersionCode(info)
    } catch (_: Exception) {
        0L
    }

    fun parseRemoteBuildCode(body: String?): Long {
        if (body.isNullOrBlank()) return 0L
        return BUILD_CODE_RX.find(body)?.groupValues?.getOrNull(1)?.toLongOrNull() ?: 0L
    }

    fun parseRemoteVersionName(body: String?): String? {
        if (body.isNullOrBlank()) return null
        return VERSION_RX.find(body)?.groupValues?.getOrNull(1)
    }

    /** Verifica silenciosamente se há APK mais novo no GitHub (não baixa nada, apenas avisa). */
    fun checkLatestVersionAsync(ctx: Context, onUpdateAvailable: (remoteVersion: String, remoteBuildCode: Long) -> Unit) {
        val appCtx = ctx.applicationContext
        Thread {
            try {
                val localCode = versionCode(appCtx)
                if (localCode <= 0L) return@Thread
                val api = openWithRedirects(API, accept = "application/vnd.github+json")
                if (api.responseCode == 200) {
                    val root = JSONObject(api.inputStream.bufferedReader().use { it.readText() })
                    val body = root.optString("body", "")
                    val remoteCode = parseRemoteBuildCode(body)
                    val remoteName = parseRemoteVersionName(body)
                    if (remoteCode > localCode && !remoteName.isNullOrBlank()) {
                        onUpdateAvailable(remoteName, remoteCode)
                    }
                }
                api.disconnect()
            } catch (_: Exception) {
            }
        }.start()
    }

    /** Segue redirecionamentos HTTP (GitHub -> release-assets.githubusercontent.com) de forma explícita. */
    private fun openWithRedirects(initialUrl: String, accept: String? = null, maxHops: Int = 6): HttpURLConnection {
        var current = initialUrl
        for (hop in 0 until maxHops) {
            val conn = (URL(current).openConnection() as HttpURLConnection).apply {
                connectTimeout = 15000
                readTimeout = 30000
                instanceFollowRedirects = false
                setRequestProperty("User-Agent", "HealthyQuestRPG-Android")
                if (accept != null && hop == 0) setRequestProperty("Accept", accept)
            }
            val code = conn.responseCode
            if (code in listOf(301, 302, 303, 307, 308)) {
                val loc = conn.getHeaderField("Location")
                conn.disconnect()
                if (loc.isNullOrBlank()) throw IllegalStateException("Redirecionamento sem destino ($code)")
                current = URL(URL(current), loc).toString()
            } else {
                return conn
            }
        }
        throw IllegalStateException("Muitos redirecionamentos ao baixar atualização")
    }

    private fun toast(activity: Activity, msg: String) {
        activity.runOnUiThread {
            Toast.makeText(activity.applicationContext, msg, Toast.LENGTH_LONG).show()
        }
    }

    /** Verifica a release `latest-apk`, baixa o APK se houver versão mais nova e abre o instalador do Android. */
    fun checkAndInstall(activity: Activity, status: (String) -> Unit) {
        val ctx = activity.applicationContext
        Thread {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ctx.packageManager.canRequestPackageInstalls()) {
                    val msg = "Permita \"Instalar apps desconhecidos\" para o Healthy Quest e toque em Atualizar de novo."
                    status(msg)
                    toast(activity, msg)
                    activity.runOnUiThread {
                        activity.startActivity(
                            Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${ctx.packageName}"))
                        )
                    }
                    return@Thread
                }

                status("Verificando atualização…")
                var downloadUrl = DIRECT_APK
                var expectedSize = 0L
                val localCode = versionCode(ctx)
                val localName = versionName(ctx)

                val api = openWithRedirects(API, accept = "application/vnd.github+json")
                if (api.responseCode == 200) {
                    val root = JSONObject(api.inputStream.bufferedReader().use { it.readText() })
                    val body = root.optString("body", "")
                    val remoteCode = parseRemoteBuildCode(body)
                    val remoteName = parseRemoteVersionName(body)

                    if (remoteCode > 0 && localCode > 0 && remoteCode <= localCode) {
                        val upToDate = "Você já está na versão mais recente (v$localName)."
                        status(upToDate)
                        toast(activity, upToDate)
                        api.disconnect()
                        return@Thread
                    }

                    val assets = root.optJSONArray("assets")
                    if (assets != null) {
                        for (i in 0 until assets.length()) {
                            val a = assets.getJSONObject(i)
                            if (a.optString("name").endsWith(".apk")) {
                                downloadUrl = a.optString("browser_download_url", DIRECT_APK)
                                expectedSize = a.optLong("size", 0L)
                                break
                            }
                        }
                    }
                    if (remoteName != null) status("Nova versão v$remoteName encontrada! Baixando…")
                } else {
                    status("Baixando versão mais recente…")
                }
                api.disconnect()

                val dir = File(ctx.cacheDir, "updates").apply { mkdirs() }
                val out = File(dir, "HealthyQuestRPG.apk")
                if (out.exists()) out.delete()

                val dl = openWithRedirects(downloadUrl)
                if (dl.responseCode != 200) {
                    val err = "Erro ao baixar APK (HTTP ${dl.responseCode})."
                    dl.disconnect()
                    status(err)
                    toast(activity, err)
                    return@Thread
                }

                val total = dl.contentLengthLong.takeIf { it > 0 } ?: expectedSize
                var done = 0L
                var lastPct = -1
                dl.inputStream.use { input ->
                    out.outputStream().use { os ->
                        val buf = ByteArray(32 * 1024)
                        while (true) {
                            val n = input.read(buf)
                            if (n <= 0) break
                            os.write(buf, 0, n)
                            done += n
                            if (total > 0) {
                                val pct = (done * 100 / total).toInt().coerceIn(0, 100)
                                if (pct != lastPct && pct % 10 == 0) {
                                    lastPct = pct
                                    status("Baixando atualização… $pct%")
                                }
                            }
                        }
                    }
                }
                dl.disconnect()

                // Validação básica: APK precisa ser um arquivo ZIP ('PK') com tamanho mínimo
                val header = ByteArray(2)
                val validZip = out.length() > 100_000L && out.inputStream().use { it.read(header) == 2 && header[0] == 'P'.code.toByte() && header[1] == 'K'.code.toByte() }
                if (!validZip) {
                    out.delete()
                    val err = "Download incompleto ou inválido. Tente novamente."
                    status(err)
                    toast(activity, err)
                    return@Thread
                }

                val uri = FileProvider.getUriForFile(ctx, "${ctx.packageName}.fileprovider", out)
                val install = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(uri, "application/vnd.android.package-archive")
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                status("Download concluído! Confirme a instalação na tela do Android.")
                toast(activity, "Abrindo instalador do Healthy Quest…")
                activity.runOnUiThread { activity.startActivity(install) }
            } catch (e: Exception) {
                val err = "Falha na atualização: ${e.message ?: "erro de rede"}"
                status(err)
                toast(activity, err)
            }
        }.start()
    }
}
