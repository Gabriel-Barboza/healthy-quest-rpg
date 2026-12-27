package com.healthyquest.rpg

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    private val pullJs = "(function(){try{var raw=localStorage.getItem('fitquest_32bit_save_v2');if(raw&&window.AndroidBridge){window.AndroidBridge.syncStateJson(raw);}}catch(e){}})();"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.parseColor("#171326")
        window.navigationBarColor = Color.parseColor("#12101c")

        requestNotifPermissionIfNeeded()
        scheduleBackgroundReminders()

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
            }
        }
        webView.addJavascriptInterface(AndroidBridge(), "AndroidBridge")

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
        val tab = intent.getStringExtra("tab")
        if (!tab.isNullOrBlank() && ::webView.isInitialized) {
            webView.loadUrl("https://healthy-quest-rpg.vercel.app/index.html?tab=$tab")
        }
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

    private fun scheduleBackgroundReminders() {
        val req = PeriodicWorkRequestBuilder<ReminderWorker>(2, TimeUnit.HOURS).build()
        WorkManager.getInstance(applicationContext).enqueueUniquePeriodicWork(
            "healthy_quest_reminders",
            ExistingPeriodicWorkPolicy.KEEP,
            req
        )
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
    }
}
