package com.healthyquest.rpg

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    @Volatile private var pendingUpdateVersion: String? = null
    private var updateToastShown = false

    private val pullJs = "(function(){try{var raw=localStorage.getItem('fitquest_32bit_save_v2');if(raw&&window.AndroidBridge){window.AndroidBridge.syncStateJson(raw);}}catch(e){}})();"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.parseColor("#171326")
        window.navigationBarColor = Color.parseColor("#12101c")

        requestNotifPermissionIfNeeded()
        Reminders.schedule(applicationContext)

        webView = WebView(this)
        setContentView(webView)

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.userAgentString = "${settings.userAgentString} HealthyQuestAPK"

        webView.setBackgroundColor(Color.parseColor("#12101c"))
        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                view?.evaluateJavascript(pullJs, null)
                pendingUpdateVersion?.let { ver -> notifyWebUpdateBanner(ver) }
            }
        }
        webView.addJavascriptInterface(AndroidBridge(), "AndroidBridge")

        AppUpdater.checkLatestVersionAsync(applicationContext) { remoteVer, _ ->
            pendingUpdateVersion = remoteVer
            runOnUiThread {
                if (!updateToastShown) {
                    updateToastShown = true
                    android.widget.Toast.makeText(
                        applicationContext,
                        "Nova versão do Healthy Quest (v$remoteVer) disponível!",
                        android.widget.Toast.LENGTH_LONG
                    ).show()
                }
                notifyWebUpdateBanner(remoteVer)
            }
        }

        val startTab = intent?.getStringExtra("tab")
        val targetUrl = if (!startTab.isNullOrBlank()) {
            "https://healthy-quest-rpg.vercel.app/index.html?tab=$startTab"
        } else {
            "https://healthy-quest-rpg.vercel.app/"
        }
        webView.loadUrl(targetUrl)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val tab = intent.getStringExtra("tab") ?: intent.data?.lastPathSegment
        if (!tab.isNullOrBlank() && ::webView.isInitialized) {
            val safeTab = JSONObject.quote(tab)
            webView.evaluateJavascript(
                "(function(){if(typeof window.hqSwitchTab==='function'){window.hqSwitchTab($safeTab);return 'ok';}return 'reload';})();"
            ) { res ->
                if (res == null || !res.contains("ok")) {
                    webView.loadUrl("https://healthy-quest-rpg.vercel.app/index.html?tab=$tab")
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        Reminders.schedule(applicationContext)
    }

    override fun onPause() {
        super.onPause()
        if (::webView.isInitialized) {
            webView.evaluateJavascript(pullJs, null)
        }
        refreshAllWidgets(applicationContext)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }

    private fun requestNotifPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 101)
            }
        }
    }

    private fun jsStatus(msg: String) {
        if (!::webView.isInitialized) return
        val js = "window.hqApkStatus&&window.hqApkStatus(${JSONObject.quote(msg)})"
        runOnUiThread { webView.evaluateJavascript(js, null) }
    }

    private fun notifyWebUpdateBanner(remoteVer: String) {
        if (!::webView.isInitialized) return
        val js = "window.hqNotifyApkUpdate&&window.hqNotifyApkUpdate(${JSONObject.quote(remoteVer)})"
        runOnUiThread { webView.evaluateJavascript(js, null) }
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun setCloudCode(code: String) {
            val clean = code.trim().lowercase().replace(Regex("[^a-z0-9_-]"), "").take(36)
            if (clean.length >= 4) {
                CloudSync.saveCode(applicationContext, clean)
                refreshAllWidgets(applicationContext)
            }
        }

        @JavascriptInterface
        fun syncStateJson(rawJson: String) {
            if (rawJson.isNotBlank()) {
                CloudSync.saveLocalStateFromWebView(applicationContext, rawJson)
                refreshAllWidgets(applicationContext)
            }
        }

        @JavascriptInterface
        fun appVersion(): String = AppUpdater.versionName(applicationContext)

        @JavascriptInterface
        fun notificationsEnabled(): Boolean = Reminders.notificationsEnabled(applicationContext)

        @JavascriptInterface
        fun setReminderPrefs(waterMin: Int, workoutTime: String) {
            Reminders.setPrefs(applicationContext, waterMin, workoutTime)
        }

        @JavascriptInterface
        fun testNotification() {
            runOnUiThread {
                if (!Reminders.notificationsEnabled(applicationContext)) {
                    requestNotifPermissionIfNeeded()
                    jsStatus("As notificações estão bloqueadas. Abrindo as configurações — ative \"Permitir notificações\".")
                    openNotificationSettings()
                } else {
                    Reminders.showTest(applicationContext)
                    jsStatus("Notificação de teste enviada (olhe a barra de status).")
                }
            }
        }

        @JavascriptInterface
        fun openNotificationSettings() {
            runOnUiThread {
                val i = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                startActivity(i)
            }
        }

        @JavascriptInterface
        fun openBatterySettings() {
            runOnUiThread {
                try {
                    startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
                } catch (_: Exception) {
                    startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
                }
            }
        }

        @JavascriptInterface
        fun checkUpdate() {
            AppUpdater.checkAndInstall(this@MainActivity) { jsStatus(it) }
        }
    }
}
