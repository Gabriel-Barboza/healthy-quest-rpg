package com.healthyquest.rpg

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

object AppUpdater {
    private const val API = "https://api.github.com/repos/Gabriel-Barboza/healthy-quest-rpg/releases/tags/latest-apk"

    fun versionName(ctx: Context): String = try {
        ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName ?: "?"
    } catch (_: Exception) {
        "?"
    }

    private fun parseIso(s: String): Long = try {
        SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }.parse(s)?.time ?: 0L
    } catch (_: Exception) {
        0L
    }

    /** Verifica a release `latest-apk`, baixa se for mais nova que a instalada e abre o instalador do Android. */
    fun checkAndInstall(activity: Activity, status: (String) -> Unit) {
        val ctx = activity.applicationContext
        Thread {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ctx.packageManager.canRequestPackageInstalls()) {
                    status("Permita \"Instalar apps desconhecidos\" para o Healthy Quest e toque em Atualizar de novo.")
                    activity.runOnUiThread {
                        activity.startActivity(
                            Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${ctx.packageName}"))
                        )
                    }
                    return@Thread
                }

                status("Verificando atualização…")
                val api = (URL(API).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 15000; readTimeout = 20000
                    setRequestProperty("Accept", "application/vnd.github+json")
                    setRequestProperty("User-Agent", "HealthyQuestRPG")
                }
                if (api.responseCode != 200) {
                    status("Não consegui consultar o GitHub (${api.responseCode}). Tente de novo.")
                    return@Thread
                }
                val root = JSONObject(api.inputStream.bufferedReader().use { it.readText() })
                val assets = root.optJSONArray("assets")
                var asset: JSONObject? = null
                if (assets != null) {
                    for (i in 0 until assets.length()) {
                        val a = assets.getJSONObject(i)
                        if (a.optString("name").endsWith(".apk")) { asset = a; break }
                    }
                }
                if (asset == null) {
                    status("Nenhum APK encontrado na release.")
                    return@Thread
                }

                val assetTime = parseIso(asset.optString("updated_at"))
                val installedAt = ctx.packageManager.getPackageInfo(ctx.packageName, 0).lastUpdateTime
                if (assetTime in 1..installedAt) {
                    status("✅ Você já está na versão mais recente (v${versionName(ctx)}).")
                    return@Thread
                }

                val dir = File(ctx.cacheDir, "updates").apply { mkdirs() }
                val out = File(dir, "HealthyQuestRPG.apk")
                val dl = (URL(asset.getString("browser_download_url")).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 15000; readTimeout = 30000; instanceFollowRedirects = true
                    setRequestProperty("User-Agent", "HealthyQuestRPG")
                }
                val total = dl.contentLengthLong.takeIf { it > 0 } ?: asset.optLong("size", 0L)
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
                                val pct = (done * 100 / total).toInt()
                                if (pct != lastPct && pct % 5 == 0) { lastPct = pct; status("Baixando atualização… $pct%") }
                            }
                        }
                    }
                }

                val uri = FileProvider.getUriForFile(ctx, "${ctx.packageName}.fileprovider", out)
                val install = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(uri, "application/vnd.android.package-archive")
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                status("Pronto! Confirme a instalação na tela do Android. Se aparecer \"App não instalado\", desinstale e instale de novo uma única vez (seu progresso está salvo na nuvem).")
                activity.runOnUiThread { activity.startActivity(install) }
            } catch (e: Exception) {
                status("Falha na atualização: ${e.message ?: "erro de rede"}")
            }
        }.start()
    }
}
