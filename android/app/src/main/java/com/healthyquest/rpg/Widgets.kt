package com.healthyquest.rpg

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.widget.RemoteViews
import org.json.JSONObject
import java.util.Locale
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

private fun broadcastIntent(context: Context, cls: Class<*>, action: String, reqCode: Int): PendingIntent {
    val i = Intent(context, cls).apply { this.action = action }
    return PendingIntent.getBroadcast(
        context, reqCode, i,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
}

private fun bindNavBar(context: Context, rv: RemoteViews, baseCode: Int) {
    rv.setOnClickPendingIntent(R.id.wnav_hero, openAppIntent(context, "hero", baseCode + 1))
    rv.setOnClickPendingIntent(R.id.wnav_royal, openAppIntent(context, "rank", baseCode + 2))
    rv.setOnClickPendingIntent(R.id.wnav_workouts, openAppIntent(context, "workouts", baseCode + 3))
    rv.setOnClickPendingIntent(R.id.wnav_battle, openAppIntent(context, "battle", baseCode + 4))
    rv.setOnClickPendingIntent(R.id.wnav_health, openAppIntent(context, "health", baseCode + 5))
    rv.setOnClickPendingIntent(R.id.wnav_config, openAppIntent(context, "config", baseCode + 6))
}

private fun heroRankForLevel(level: Int): String = when {
    level >= 40 -> "RANK SSS"
    level >= 30 -> "RANK SS"
    level >= 22 -> "RANK S"
    level >= 15 -> "RANK A"
    level >= 10 -> "RANK B"
    level >= 6 -> "RANK C"
    level >= 3 -> "RANK D"
    else -> "RANK E"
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

// ===== 1. WIDGET ÁGUA (1:1 com widget-water.html) =====
class WaterWidgetProvider : AppWidgetProvider() {
    companion object {
        const val ACTION_WATER_200 = "com.healthyquest.rpg.ACTION_WATER_200"
        const val ACTION_WATER_400 = "com.healthyquest.rpg.ACTION_WATER_400"
        const val ACTION_WATER_500 = "com.healthyquest.rpg.ACTION_WATER_500"
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        val delta = when (intent.action) {
            ACTION_WATER_200 -> 200
            ACTION_WATER_400 -> 400
            ACTION_WATER_500 -> 500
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
            try { updateViews(context, CloudSync.fetchState(context)) } finally { pending.finish() }
        }
    }

    private fun updateViews(context: Context, state: JSONObject?) {
        val mgr = AppWidgetManager.getInstance(context)
        val ids = mgr.getAppWidgetIds(ComponentName(context, WaterWidgetProvider::class.java))
        if (ids.isEmpty()) return

        val ml = state?.optInt("waterTodayMl", 0) ?: 0
        val goal = max(500, state?.optInt("waterGoalMl", 2000) ?: 2000)
        val pct = min(100, ((ml.toDouble() / goal) * 100.0).roundToInt())
        val streak = CloudSync.getWaterStreak(state)
        val glassBmp = WidgetArt.drawWaterGlass(pct, ml)
        val plural = if (streak == 1) "dia seguido" else "dias seguidos"

        for (id in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_water)
            rv.setTextViewText(R.id.w_water_streak, "🔥 Streak de Água: $streak $plural")
            rv.setImageViewBitmap(R.id.w_water_glass, glassBmp)
            rv.setTextViewText(
                R.id.w_water_msg,
                if (ml >= goal) "✅ Meta batida! ($ml/$goal ml)" else "Faltam ${goal - ml} ml para a meta ($goal ml)"
            )
            rv.setOnClickPendingIntent(R.id.w_water_open, openAppIntent(context, "health", 10))
            rv.setOnClickPendingIntent(R.id.w_btn_200, broadcastIntent(context, WaterWidgetProvider::class.java, ACTION_WATER_200, 200))
            rv.setOnClickPendingIntent(R.id.w_btn_400, broadcastIntent(context, WaterWidgetProvider::class.java, ACTION_WATER_400, 400))
            rv.setOnClickPendingIntent(R.id.w_btn_500, broadcastIntent(context, WaterWidgetProvider::class.java, ACTION_WATER_500, 500))
            bindNavBar(context, rv, 100)
            mgr.updateAppWidget(id, rv)
        }
    }
}

// ===== 2. WIDGET MODO ROYAL (1:1 com widget-royal.html) =====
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
        val royal = CloudSync.calcRoyalSummary(state)

        for (id in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_royal)
            if (royal == null) {
                rv.setTextViewText(R.id.w_royal_days, "INATIVO")
                rv.setTextViewText(R.id.w_royal_sub, "ABRA O APP E INICIE O MODO ROYAL")
                rv.setTextViewText(R.id.w_royal_start, "--")
                rv.setTextViewText(R.id.w_royal_cur, "--")
                rv.setTextViewText(R.id.w_royal_goal, "--")
                rv.setTextViewText(R.id.w_royal_pct, "0%")
                rv.setProgressBar(R.id.w_royal_prog, 100, 0, false)
                rv.setTextViewText(R.id.w_royal_meta, "Meta desta semana: -- kg")
            } else {
                rv.setTextViewText(R.id.w_royal_days, if (royal.daysLeft == 0) "DIA FINAL!" else "FALTAM ${royal.daysLeft} DIAS")
                rv.setTextViewText(R.id.w_royal_sub, "PRAZO: ${royal.deadlineDate} • SEMANA ${royal.currentWeek}/${royal.totalWeeks}")
                rv.setTextViewText(R.id.w_royal_start, String.format(Locale.US, "%.1fkg", royal.startWeight))
                rv.setTextViewText(R.id.w_royal_cur, String.format(Locale.US, "%.1fkg", royal.currentWeight))
                rv.setTextViewText(R.id.w_royal_goal, String.format(Locale.US, "%.1fkg", royal.targetWeight))
                rv.setTextViewText(R.id.w_royal_pct, String.format(Locale.US, "%d%% (-%.1f kg)", royal.progressPct, royal.actualLoss))
                rv.setProgressBar(R.id.w_royal_prog, 100, royal.progressPct, false)
                rv.setTextViewText(
                    R.id.w_royal_meta,
                    String.format(Locale.US, "Meta da semana: -%.1f kg • Barreira do Boss: %d%%", royal.thisWeekTarget, royal.bossBarrierPct)
                )
            }
            rv.setOnClickPendingIntent(R.id.w_royal_open, openAppIntent(context, "rank", 20))
            bindNavBar(context, rv, 210)
            mgr.updateAppWidget(id, rv)
        }
    }
}

// ===== 3. WIDGET MISSÕES DIÁRIAS (1:1 com widget-missions.html) =====
class MissionsWidgetProvider : AppWidgetProvider() {
    companion object {
        const val ACTION_HERO_HOP = "com.healthyquest.rpg.ACTION_HERO_HOP"
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_HERO_HOP) {
            updateViews(context, CloudSync.getCachedState(context))
        }
    }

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
        val goalMl = max(500, state?.optInt("waterGoalMl", 2000) ?: 2000)
        val royal = CloudSync.calcRoyalSummary(state)
        val dq = state?.optJSONObject("dailyQuests")
        val heroBmp = WidgetArt.drawHeroCard(state)

        fun bindQuest(rv: RemoteViews, qId: Int, rId: Int, done: Boolean, title: String, reward: String) {
            rv.setTextViewText(qId, if (done) "☑ $title" else "⬜ $title")
            rv.setTextViewText(rId, if (done) "FEITO!" else reward)
            rv.setTextColor(rId, if (done) Color.parseColor("#4ADE80") else Color.parseColor("#FACC15"))
        }

        for (id in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_missions)
            rv.setImageViewBitmap(R.id.w_mis_hero_img, heroBmp)
            rv.setTextViewText(R.id.w_mis_name, "$name (${heroRankForLevel(lv)})")
            rv.setTextViewText(R.id.w_mis_meta, "Nv $lv • ⚡ $energy/4 • 🔥 ${streak}s")
            rv.setTextViewText(
                R.id.w_mis_royal,
                if (royal != null) "👑 Dragão do Sedentarismo em ${royal.daysLeft} dias (${royal.progressPct}%)" else "👑 Modo Royal inativo"
            )
            bindQuest(rv, R.id.w_mis_q1, R.id.w_mis_r1, dq?.optBoolean("workout") == true, "Fazer 1 sessão de treino hoje", "+20 XP")
            bindQuest(rv, R.id.w_mis_q2, R.id.w_mis_r2, dq?.optBoolean("water") == true, "Bater meta de água ($goalMl ml)", "+25 XP")
            bindQuest(rv, R.id.w_mis_q3, R.id.w_mis_r3, dq?.optBoolean("recipe") == true, "Fazer 1 receita BR fit", "+15 XP")
            bindQuest(rv, R.id.w_mis_q4, R.id.w_mis_r4, dq?.optBoolean("battle") == true, "Vencer 1 fase do Mapa", "+15 XP")

            rv.setOnClickPendingIntent(R.id.w_mis_open, openAppIntent(context, "hero", 30))
            rv.setOnClickPendingIntent(R.id.w_mis_hero_img, broadcastIntent(context, MissionsWidgetProvider::class.java, ACTION_HERO_HOP, 31))
            bindNavBar(context, rv, 310)
            mgr.updateAppWidget(id, rv)
        }
    }
}

// ===== 4. WIDGET TREINO & COMBO (1:1 com widget-workout.html) =====
class WorkoutWidgetProvider : AppWidgetProvider() {
    companion object {
        const val ACTION_TYPE_PREV = "com.healthyquest.rpg.WRK_TYPE_PREV"
        const val ACTION_TYPE_NEXT = "com.healthyquest.rpg.WRK_TYPE_NEXT"
        const val ACTION_MIN_DEC = "com.healthyquest.rpg.WRK_MIN_DEC"
        const val ACTION_MIN_INC = "com.healthyquest.rpg.WRK_MIN_INC"
        const val ACTION_ADD_COMBO = "com.healthyquest.rpg.WRK_ADD_COMBO"
        const val ACTION_CLEAR_COMBO = "com.healthyquest.rpg.WRK_CLEAR_COMBO"
        const val ACTION_SUBMIT = "com.healthyquest.rpg.WRK_SUBMIT"
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        when (intent.action) {
            ACTION_TYPE_PREV -> { CloudSync.cycleDraftType(context, -1); updateViews(context, CloudSync.getCachedState(context)) }
            ACTION_TYPE_NEXT -> { CloudSync.cycleDraftType(context, 1); updateViews(context, CloudSync.getCachedState(context)) }
            ACTION_MIN_DEC -> { CloudSync.adjustDraftMinutes(context, -15); updateViews(context, CloudSync.getCachedState(context)) }
            ACTION_MIN_INC -> { CloudSync.adjustDraftMinutes(context, 15); updateViews(context, CloudSync.getCachedState(context)) }
            ACTION_ADD_COMBO -> { CloudSync.addCurrentToCombo(context); updateViews(context, CloudSync.getCachedState(context)) }
            ACTION_CLEAR_COMBO -> { CloudSync.clearDraftCombo(context); updateViews(context, CloudSync.getCachedState(context)) }
            ACTION_SUBMIT -> {
                val pending = goAsync()
                widgetExecutor.execute {
                    try {
                        val updated = CloudSync.logWorkoutSessionAndSync(context)
                        updateViews(context, updated)
                        refreshAllWidgets(context)
                    } finally {
                        pending.finish()
                    }
                }
            }
        }
    }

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

        val locked = CloudSync.hasTrainedToday(state)
        val streak = state?.optInt("streakWeeks", 0) ?: 0
        val typeIdx = CloudSync.getDraftTypeIdx(context)
        val opt = CloudSync.WORKOUT_OPTIONS[typeIdx]
        val mins = CloudSync.getDraftMinutes(context)
        val combo = CloudSync.getDraftCombo(context)
        val activeEntries = if (combo.isNotEmpty()) combo else listOf(ComboEntry(typeIdx, mins))
        val prev = CloudSync.calcSessionPreview(activeEntries, streak)

        val comboText = if (combo.isEmpty()) {
            "Sem combo (toque ➕ COMBO para somar 2+ treinos)"
        } else {
            val summary = combo.mapIndexed { idx, e ->
                val o = CloudSync.WORKOUT_OPTIONS[e.typeIdx.coerceIn(0, CloudSync.WORKOUT_OPTIONS.lastIndex)]
                "${idx + 1}. ${o.shortName} (${e.minutes}m)"
            }.joinToString(" + ")
            "🔥 $summary"
        }

        val previewText = when {
            locked -> "✅ Sessão de hoje já registrada! Volta amanhã."
            prev.comboPct > 0 -> "COMBO ${prev.count}x (+${prev.comboPct}%): +${prev.xp} XP • +${prev.gold}🪙 • +${prev.energy}⚡ (${prev.totalMinutes}m)"
            else -> "Ganho: +${prev.xp} XP • +${prev.gold}🪙 • +${prev.energy}⚡ (${prev.totalMinutes}m)"
        }

        for (id in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_workout)
            rv.setTextViewText(R.id.w_wrk_type_label, "${opt.icon} ${opt.name}")
            rv.setTextViewText(R.id.w_wrk_min_label, "$mins min")
            rv.setTextViewText(R.id.w_wrk_combo_text, comboText)
            rv.setTextViewText(R.id.w_wrk_preview, previewText)
            rv.setTextViewText(
                R.id.w_wrk_submit,
                if (locked) "✅ SESSÃO DE HOJE CONCLUÍDA" else if (combo.size >= 2) "🔥 REGISTRAR COMBO (${combo.size}x)!" else "⚔️ REGISTRAR SESSÃO DE HOJE!"
            )

            rv.setOnClickPendingIntent(R.id.w_wrk_open, openAppIntent(context, "workouts", 40))
            rv.setOnClickPendingIntent(R.id.w_wrk_type_prev, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_TYPE_PREV, 41))
            rv.setOnClickPendingIntent(R.id.w_wrk_type_next, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_TYPE_NEXT, 42))
            rv.setOnClickPendingIntent(R.id.w_wrk_min_dec, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_MIN_DEC, 43))
            rv.setOnClickPendingIntent(R.id.w_wrk_min_inc, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_MIN_INC, 44))
            rv.setOnClickPendingIntent(R.id.w_wrk_add_combo, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_ADD_COMBO, 45))
            rv.setOnClickPendingIntent(R.id.w_wrk_clear_combo, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_CLEAR_COMBO, 46))
            rv.setOnClickPendingIntent(R.id.w_wrk_submit, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_SUBMIT, 47))
            bindNavBar(context, rv, 410)
            mgr.updateAppWidget(id, rv)
        }
    }
}
