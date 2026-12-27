package com.healthyquest.rpg

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import org.json.JSONObject
import java.util.concurrent.Executors
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

private val widgetExecutor = Executors.newSingleThreadExecutor()

private fun openAppIntent(context: Context, tab: String, reqCode: Int): PendingIntent {
    val intent = Intent(context, MainActivity::class.java).apply {
        putExtra("tab", tab)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    return PendingIntent.getActivity(
        context, reqCode, intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
}

fun refreshAllWidgets(context: Context) {
    val mgr = AppWidgetManager.getInstance(context)
    val providers = listOf(
        WaterWidgetProvider::class.java,
        RoyalWidgetProvider::class.java,
        MissionsWidgetProvider::class.java,
        WorkoutWidgetProvider::class.java
    )
    for (cls in providers) {
        val ids = mgr.getAppWidgetIds(ComponentName(context, cls))
        if (ids.isNotEmpty()) {
            val i = Intent(context, cls).apply {
                action = AppWidgetManager.ACTION_APPWIDGET_UPDATE
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
            }
            context.sendBroadcast(i)
        }
    }
}

// ===== 1. WIDGET ÁGUA (com botões +200ml / +400ml ao vivo!) =====
class WaterWidgetProvider : AppWidgetProvider() {
    companion object {
        const val ACTION_WATER_200 = "com.healthyquest.rpg.ACTION_WATER_200"
        const val ACTION_WATER_400 = "com.healthyquest.rpg.ACTION_WATER_400"
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        val delta = when (intent.action) {
            ACTION_WATER_200 -> 200
            ACTION_WATER_400 -> 400
            else -> 0
        }
        if (delta > 0) {
            val pending = goAsync()
            widgetExecutor.execute {
                try {
                    val updated = CloudSync.addWaterAndSync(context, delta)
                    updateViews(context, updated)
                    refreshAllWidgets(context)
                } finally {
                    pending.finish()
                }
            }
        }
    }

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        updateViews(context, CloudSync.getCachedState(context))
        val pending = goAsync()
        widgetExecutor.execute {
            try {
                updateViews(context, CloudSync.fetchState(context))
            } finally {
                pending.finish()
            }
        }
    }

    private fun updateViews(context: Context, state: JSONObject?) {
        val mgr = AppWidgetManager.getInstance(context)
        val ids = mgr.getAppWidgetIds(ComponentName(context, WaterWidgetProvider::class.java))
        if (ids.isEmpty()) return
        val code = CloudSync.getCode(context)
        val ml = state?.optInt("waterTodayMl", 0) ?: 0
        val goal = max(500, state?.optInt("waterGoalMl", 2000) ?: 2000)
        val pct = min(100, ((ml.toDouble() / goal) * 100.0).roundToInt())
        val streakDays = state?.optJSONArray("waterGoalDays")?.length() ?: 0

        for (id in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_water)
            rv.setTextViewText(R.id.w_water_main, if (code.length < 4) "Abra o app e defina seu código" else "$ml / $goal ml ($pct%)")
            rv.setTextViewText(R.id.w_water_sub, if (ml >= goal) "✅ Meta batida! • 💧 $streakDays dias" else "Faltam ${goal - ml} ml • 💧 $streakDays dias")
            rv.setProgressBar(R.id.w_water_prog, 100, pct, false)
            rv.setOnClickPendingIntent(R.id.w_water_root, openAppIntent(context, "health", 10))

            val p200 = PendingIntent.getBroadcast(
                context, 200, Intent(context, WaterWidgetProvider::class.java).apply { action = ACTION_WATER_200 },
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val p400 = PendingIntent.getBroadcast(
                context, 400, Intent(context, WaterWidgetProvider::class.java).apply { action = ACTION_WATER_400 },
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            rv.setOnClickPendingIntent(R.id.w_btn_200, p200)
            rv.setOnClickPendingIntent(R.id.w_btn_400, p400)
            mgr.updateAppWidget(id, rv)
        }
    }
}

// ===== 2. WIDGET MODO ROYAL (Dragão do Sedentarismo) =====
class RoyalWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        updateViews(context, CloudSync.getCachedState(context))
        val pending = goAsync()
        widgetExecutor.execute {
            try { updateViews(context, CloudSync.fetchState(context)) } finally { pending.finish() }
        }
    }

    private fun updateViews(context: Context, state: JSONObject?) {
        val mgr = AppWidgetManager.getInstance(context)
        val ids = mgr.getAppWidgetIds(ComponentName(context, RoyalWidgetProvider::class.java))
        if (ids.isEmpty()) return
        val p = state?.optJSONObject("persona")
        val active = p?.optBoolean("active", false) == true

        for (id in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_royal)
            if (!active) {
                rv.setTextViewText(R.id.w_royal_days, "MODO ROYAL INATIVO")
                rv.setTextViewText(R.id.w_royal_weights, "Abra o app e trace sua meta!")
                rv.setProgressBar(R.id.w_royal_prog, 100, 0, false)
            } else {
                val startW = p!!.optDouble("startWeight", 90.0)
                val curW = p.optDouble("currentWeight", startW)
                val goalLoss = max(0.5, p.optDouble("goalLossKg", 6.0))
                val targetW = startW - goalLoss
                val lost = max(0.0, startW - curW)
                val pct = min(100, ((lost / goalLoss) * 100.0).roundToInt())
                val daysLeft = CloudSync.calcDaysLeft(p.optString("deadlineDate")) ?: 66
                rv.setTextViewText(R.id.w_royal_days, if (daysLeft == 0) "🐉 DIA FINAL!" else "🐉 FALTAM $daysLeft DIAS")
                rv.setTextViewText(
                    R.id.w_royal_weights,
                    String.format("Início %.1fkg • Atual %.1fkg • Meta %.1fkg (%d%%)", startW, curW, targetW, pct)
                )
                rv.setProgressBar(R.id.w_royal_prog, 100, pct, false)
            }
            rv.setOnClickPendingIntent(R.id.w_royal_root, openAppIntent(context, "rank", 20))
            mgr.updateAppWidget(id, rv)
        }
    }
}

// ===== 3. WIDGET MISSÕES DIÁRIAS =====
class MissionsWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        updateViews(context, CloudSync.getCachedState(context))
        val pending = goAsync()
        widgetExecutor.execute {
            try { updateViews(context, CloudSync.fetchState(context)) } finally { pending.finish() }
        }
    }

    private fun updateViews(context: Context, state: JSONObject?) {
        val mgr = AppWidgetManager.getInstance(context)
        val ids = mgr.getAppWidgetIds(ComponentName(context, MissionsWidgetProvider::class.java))
        if (ids.isEmpty()) return
        val name = state?.optString("name", "Herói") ?: "Herói"
        val lv = state?.optInt("level", 1) ?: 1
        val energy = state?.optInt("energy", 2) ?: 2
        val streak = state?.optInt("streakWeeks", 0) ?: 0
        val dq = state?.optJSONObject("dailyQuests")
        val q1 = if (dq?.optBoolean("workout") == true) "✅" else "⬜"
        val q2 = if (dq?.optBoolean("water") == true) "✅" else "⬜"
        val q3 = if (dq?.optBoolean("recipe") == true) "✅" else "⬜"
        val q4 = if (dq?.optBoolean("battle") == true) "✅" else "⬜"

        for (id in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_missions)
            rv.setTextViewText(R.id.w_mis_hero, "🛡️ $name • Nv $lv • ⚡$energy/4 • 🔥${streak}s")
            rv.setTextViewText(R.id.w_mis_list, "$q1 Treino do dia   $q2 Meta de água\n$q3 Receita BR fit   $q4 Fase no Mapa")
            rv.setOnClickPendingIntent(R.id.w_mis_root, openAppIntent(context, "hero", 30))
            mgr.updateAppWidget(id, rv)
        }
    }
}

// ===== 4. WIDGET TREINO RÁPIDO =====
class WorkoutWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        updateViews(context, CloudSync.getCachedState(context))
        val pending = goAsync()
        widgetExecutor.execute {
            try { updateViews(context, CloudSync.fetchState(context)) } finally { pending.finish() }
        }
    }

    private fun updateViews(context: Context, state: JSONObject?) {
        val mgr = AppWidgetManager.getInstance(context)
        val ids = mgr.getAppWidgetIds(ComponentName(context, WorkoutWidgetProvider::class.java))
        if (ids.isEmpty()) return
        val today = CloudSync.todayKey()
        val workouts = state?.optJSONArray("workouts")
        var trainedToday = false
        if (workouts != null) {
            for (i in 0 until min(5, workouts.length())) {
                if (workouts.optJSONObject(i)?.optString("date") == today) { trainedToday = true; break }
            }
        }
        val streak = state?.optInt("streakWeeks", 0) ?: 0

        for (id in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_workout)
            rv.setTextViewText(
                R.id.w_wrk_status,
                if (trainedToday) "✅ Treino de hoje concluído! (🔥 ${streak}s)" else "⚔️ Ainda não treinou hoje • Monte seu Combo!"
            )
            rv.setOnClickPendingIntent(R.id.w_wrk_root, openAppIntent(context, "workouts", 40))
            mgr.updateAppWidget(id, rv)
        }
    }
}
