package com.healthyquest.rpg

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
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
    rv.setImageViewBitmap(R.id.wnav_hero, WidgetArt.navTileBitmap(context, "🛡️", "Herói"))
    rv.setImageViewBitmap(R.id.wnav_royal, WidgetArt.navTileBitmap(context, "👑", "Royal"))
    rv.setImageViewBitmap(R.id.wnav_workouts, WidgetArt.navTileBitmap(context, "🏋️", "Treinos"))
    rv.setImageViewBitmap(R.id.wnav_battle, WidgetArt.navTileBitmap(context, "🗺️", "Mapa"))
    rv.setImageViewBitmap(R.id.wnav_health, WidgetArt.navTileBitmap(context, "💧", "Saúde"))
    rv.setImageViewBitmap(R.id.wnav_config, WidgetArt.navTileBitmap(context, "⚙️", "Config"))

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

// ===== 1. WIDGET ÁGUA (100% Pixel-Art Bitmap 1:1 com widget-water.html) =====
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

        val titleBmp = WidgetArt.headerBitmap(context, "💧", "WIDGET ÁGUA DIÁRIA", "#FACC15", 620, 64)
        val openBmp = WidgetArt.openChipBitmap(context, "Abrir App ↗", 200, 56)
        val streakBmp = WidgetArt.streakBadgeBitmap(context, streak, 620, 66)
        val glassBmp = WidgetArt.drawWaterGlass(context, pct, ml)
        val b200 = WidgetArt.pixelButtonBitmap(context, "", "+200 ml", "#0284C7", "#38BDF8", "#FFFFFF", 250, 84, true, 22f)
        val b400 = WidgetArt.pixelButtonBitmap(context, "", "+400 ml", "#16A34A", "#4ADE80", "#FFFFFF", 250, 84, true, 22f)
        val b500 = WidgetArt.pixelButtonBitmap(context, "", "+500 ml", "#16A34A", "#4ADE80", "#FFFFFF", 250, 84, true, 22f)
        val msgText = if (ml >= goal) "Meta batida! ($ml/$goal ml)" else "Faltam ${goal - ml} ml para a meta ($goal ml)"
        val msgBmp = WidgetArt.retroBoxTextBitmap(
            context, if (ml >= goal) "✅" else "", msgText,
            if (ml >= goal) "#4ADE80" else "#CBD5E1", null, null, 780, 48, 33f, true
        )

        for (id in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_water)
            rv.setImageViewBitmap(R.id.w_water_title, titleBmp)
            rv.setImageViewBitmap(R.id.w_water_open, openBmp)
            rv.setImageViewBitmap(R.id.w_water_streak, streakBmp)
            rv.setImageViewBitmap(R.id.w_water_glass, glassBmp)
            rv.setImageViewBitmap(R.id.w_btn_200, b200)
            rv.setImageViewBitmap(R.id.w_btn_400, b400)
            rv.setImageViewBitmap(R.id.w_btn_500, b500)
            rv.setImageViewBitmap(R.id.w_water_msg, msgBmp)

            rv.setOnClickPendingIntent(R.id.w_water_open, openAppIntent(context, "health", 10))
            rv.setOnClickPendingIntent(R.id.w_btn_200, broadcastIntent(context, WaterWidgetProvider::class.java, ACTION_WATER_200, 200))
            rv.setOnClickPendingIntent(R.id.w_btn_400, broadcastIntent(context, WaterWidgetProvider::class.java, ACTION_WATER_400, 400))
            rv.setOnClickPendingIntent(R.id.w_btn_500, broadcastIntent(context, WaterWidgetProvider::class.java, ACTION_WATER_500, 500))
            bindNavBar(context, rv, 100)
            mgr.updateAppWidget(id, rv)
        }
    }
}

// ===== 2. WIDGET MODO ROYAL (100% Pixel-Art Bitmap 1:1 com widget-royal.html) =====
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

        val titleBmp = WidgetArt.headerBitmap(context, "👑", "WIDGET MODO ROYAL", "#F87171", 600, 64)
        val openBmp = WidgetArt.openChipBitmap(context, "Abrir Royal ↗", 220, 56)

        val bannerBmp = if (royal == null) {
            WidgetArt.royalBannerBitmap(context, "INATIVO", "ABRA O APP E INICIE O MODO ROYAL")
        } else {
            WidgetArt.royalBannerBitmap(
                context,
                if (royal.daysLeft == 0) "DIA FINAL!" else "FALTAM ${royal.daysLeft} DIAS",
                "PRAZO: ${royal.deadlineDate} • SEMANA ${royal.currentWeek}/${royal.totalWeeks}"
            )
        }
        val startBmp = WidgetArt.statBoxBitmap(context, "INÍCIO", if (royal != null) String.format(Locale.US, "%.1fkg", royal.startWeight) else "--", "#FFFFFF")
        val curBmp = WidgetArt.statBoxBitmap(context, "ATUAL", if (royal != null) String.format(Locale.US, "%.1fkg", royal.currentWeight) else "--", "#FACC15")
        val goalBmp = WidgetArt.statBoxBitmap(context, "OBJETIVO", if (royal != null) String.format(Locale.US, "%.1fkg", royal.targetWeight) else "--", "#4ADE80")
        val progBmp = WidgetArt.progressBarBitmap(
            context,
            royal?.progressPct ?: 0,
            "Progresso",
            if (royal != null) String.format(Locale.US, "%d%% (-%.1f kg)", royal.progressPct, royal.actualLoss) else "0%"
        )
        val metaBmp = WidgetArt.retroBoxTextBitmap(
            context, "",
            if (royal != null) String.format(Locale.US, "Meta da semana: -%.1f kg • Barreira do Boss: %d%%", royal.thisWeekTarget, royal.bossBarrierPct) else "Meta desta semana: -- kg",
            "#CBD5E1", null, null, 780, 48, 30f, true
        )

        for (id in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_royal)
            rv.setImageViewBitmap(R.id.w_royal_title, titleBmp)
            rv.setImageViewBitmap(R.id.w_royal_open, openBmp)
            rv.setImageViewBitmap(R.id.w_royal_banner, bannerBmp)
            rv.setImageViewBitmap(R.id.w_royal_start, startBmp)
            rv.setImageViewBitmap(R.id.w_royal_cur, curBmp)
            rv.setImageViewBitmap(R.id.w_royal_goal, goalBmp)
            rv.setImageViewBitmap(R.id.w_royal_prog, progBmp)
            rv.setImageViewBitmap(R.id.w_royal_meta, metaBmp)

            rv.setOnClickPendingIntent(R.id.w_royal_open, openAppIntent(context, "rank", 20))
            bindNavBar(context, rv, 210)
            mgr.updateAppWidget(id, rv)
        }
    }
}

// ===== 3. WIDGET MISSÕES DIÁRIAS (100% Pixel-Art Bitmap 1:1 com widget-missions.html) =====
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

        val titleBmp = WidgetArt.headerBitmap(context, "📜", "MISSÕES DIÁRIAS", "#FACC15", 620, 64)
        val openBmp = WidgetArt.openChipBitmap(context, "Abrir App ↗", 200, 56)
        val heroBmp = WidgetArt.drawHeroCard(state)
        val infoBmp = WidgetArt.heroInfoBitmap(
            context,
            "$name (${heroRankForLevel(lv)})",
            "Nv $lv • ⚡ $energy/4 • 🔥 ${streak}s",
            if (royal != null) "👑 Dragão em ${royal.daysLeft} dias (${royal.progressPct}%)" else "👑 Modo Royal inativo"
        )

        fun questBmp(done: Boolean, text: String, reward: String) = WidgetArt.retroBoxTextBitmap(
            context,
            if (done) "✅" else "⬜",
            text,
            if (done) "#86EFAC" else "#F4F1FF",
            if (done) "#142B21" else "#141026",
            if (done) "#4ADE80" else "#4C3D75",
            780, 56, 30f, false,
            if (done) "FEITO!" else reward,
            if (done) "#4ADE80" else "#FACC15"
        )

        val q1 = questBmp(dq?.optBoolean("workout") == true, "Fazer 1 sessão de treino hoje", "+20 XP")
        val q2 = questBmp(dq?.optBoolean("water") == true, "Bater meta de água ($goalMl ml)", "+25 XP")
        val q3 = questBmp(dq?.optBoolean("recipe") == true, "Fazer 1 receita BR fit", "+15 XP")
        val q4 = questBmp(dq?.optBoolean("battle") == true, "Vencer 1 fase do Mapa", "+15 XP")

        for (id in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_missions)
            rv.setImageViewBitmap(R.id.w_mis_title, titleBmp)
            rv.setImageViewBitmap(R.id.w_mis_open, openBmp)
            rv.setImageViewBitmap(R.id.w_mis_hero_img, heroBmp)
            rv.setImageViewBitmap(R.id.w_mis_info, infoBmp)
            rv.setImageViewBitmap(R.id.w_mis_q1, q1)
            rv.setImageViewBitmap(R.id.w_mis_q2, q2)
            rv.setImageViewBitmap(R.id.w_mis_q3, q3)
            rv.setImageViewBitmap(R.id.w_mis_q4, q4)

            rv.setOnClickPendingIntent(R.id.w_mis_open, openAppIntent(context, "hero", 30))
            rv.setOnClickPendingIntent(R.id.w_mis_hero_img, broadcastIntent(context, MissionsWidgetProvider::class.java, ACTION_HERO_HOP, 31))
            bindNavBar(context, rv, 310)
            mgr.updateAppWidget(id, rv)
        }
    }
}

// ===== 4. WIDGET TREINO & COMBO (100% Pixel-Art Bitmap 1:1 com widget-workout.html) =====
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

        val titleBmp = WidgetArt.headerBitmap(context, "🏋️", "TREINO & COMBO", "#FACC15", 620, 64)
        val openBmp = WidgetArt.openChipBitmap(context, "Abrir App ↗", 200, 56)
        val prevBtn = WidgetArt.pixelButtonBitmap(context, "", "◀", "#0284C7", "#38BDF8", "#FFFFFF", 96, 76, false, 34f, 6f)
        val typeBox = WidgetArt.retroBoxTextBitmap(context, opt.icon, opt.name, "#FFFFFF", "#141026", "#544985", 520, 74, 34f, true)
        val nextBtn = WidgetArt.pixelButtonBitmap(context, "", "▶", "#0284C7", "#38BDF8", "#FFFFFF", 96, 76, false, 34f, 6f)

        val decBtn = WidgetArt.pixelButtonBitmap(context, "", "-15", "#0284C7", "#38BDF8", "#FFFFFF", 104, 72, true, 18f, 6f)
        val minBox = WidgetArt.retroBoxTextBitmap(context, "", "$mins min", "#7DD3FC", "#0B253D", "#38BDF8", 148, 72, 32f, true)
        val incBtn = WidgetArt.pixelButtonBitmap(context, "", "+15", "#0284C7", "#38BDF8", "#FFFFFF", 104, 72, true, 18f, 6f)
        val addBtn = WidgetArt.pixelButtonBitmap(context, "➕", "COMBO", "#D97706", "#FDE047", "#FFFFFF", 280, 72, true, 20f, 6f)
        val clrBtn = WidgetArt.pixelButtonBitmap(context, "", "✖", "#2B141F", "#F87171", "#FCA5A5", 82, 72, false, 30f, 6f)

        val comboText = if (combo.isEmpty()) {
            "Sem combo (toque ➕ COMBO para 2+ treinos)"
        } else {
            combo.mapIndexed { idx, e ->
                val o = CloudSync.WORKOUT_OPTIONS[e.typeIdx.coerceIn(0, CloudSync.WORKOUT_OPTIONS.lastIndex)]
                "${idx + 1}. ${o.shortName} ${e.minutes}m"
            }.joinToString(" + ")
        }
        val comboBmp = WidgetArt.retroBoxTextBitmap(
            context, if (combo.isNotEmpty()) "🔥" else "", comboText,
            "#FDE047", "#141026", "#4C3D75", 780, 56, 28f, true
        )

        val previewText = when {
            locked -> "Sessão de hoje já registrada! Volta amanhã."
            prev.comboPct > 0 -> "COMBO ${prev.count}x (+${prev.comboPct}%): +${prev.xp} XP • +${prev.gold} ouro • +${prev.energy}⚡"
            else -> "Ganho: +${prev.xp} XP • +${prev.gold} ouro • +${prev.energy}⚡ (${prev.totalMinutes}m)"
        }
        val previewBmp = WidgetArt.retroBoxTextBitmap(
            context, if (locked) "✅" else "", previewText,
            if (locked) "#4ADE80" else "#E2E8F0",
            if (locked) "#142B21" else "#141026",
            if (locked) "#4ADE80" else "#4C3D75",
            780, 56, 28f, true
        )

        val submitBmp = WidgetArt.pixelButtonBitmap(
            context,
            if (locked) "✅" else if (combo.size >= 2) "🔥" else "⚔️",
            if (locked) "SESSÃO CONCLUÍDA" else if (combo.size >= 2) "REGISTRAR COMBO (${combo.size}x)!" else "REGISTRAR SESSÃO DE HOJE!",
            if (locked) "#334155" else "#16A34A",
            if (locked) "#64748B" else "#4ADE80",
            "#FFFFFF", 780, 82, true, 18f, 7f
        )

        for (id in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_workout)
            rv.setImageViewBitmap(R.id.w_wrk_title, titleBmp)
            rv.setImageViewBitmap(R.id.w_wrk_open, openBmp)
            rv.setImageViewBitmap(R.id.w_wrk_type_prev, prevBtn)
            rv.setImageViewBitmap(R.id.w_wrk_type_label, typeBox)
            rv.setImageViewBitmap(R.id.w_wrk_type_next, nextBtn)
            rv.setImageViewBitmap(R.id.w_wrk_min_dec, decBtn)
            rv.setImageViewBitmap(R.id.w_wrk_min_label, minBox)
            rv.setImageViewBitmap(R.id.w_wrk_min_inc, incBtn)
            rv.setImageViewBitmap(R.id.w_wrk_add_combo, addBtn)
            rv.setImageViewBitmap(R.id.w_wrk_clear_combo, clrBtn)
            rv.setImageViewBitmap(R.id.w_wrk_combo_text, comboBmp)
            rv.setImageViewBitmap(R.id.w_wrk_preview, previewBmp)
            rv.setImageViewBitmap(R.id.w_wrk_submit, submitBmp)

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
