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
        action = Intent.ACTION_VIEW
        data = android.net.Uri.parse("hqapp://tab/$tab")
        putExtra("tab", tab)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
    }
    return PendingIntent.getActivity(
        context, reqCode, intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
}

private fun broadcastIntent(
    context: Context,
    cls: Class<*>,
    action: String,
    reqCode: Int,
    extraMin: Int? = null
): PendingIntent {
    val i = Intent(context, cls).apply {
        this.action = action
        if (extraMin != null) {
            putExtra("mins", extraMin)
            data = android.net.Uri.parse("hqwidget://min/$extraMin")
        }
    }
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

// ===== 1. WIDGET ÁGUA (1:1 com widget-water.html + onda animada ViewFlipper!) =====
class WaterWidgetProvider : AppWidgetProvider() {
    companion object {
        const val ACTION_WATER_200 = "com.healthyquest.rpg.ACTION_WATER_200"
        const val ACTION_WATER_400 = "com.healthyquest.rpg.ACTION_WATER_400"
        const val ACTION_WATER_500 = "com.healthyquest.rpg.ACTION_WATER_500"

        fun buildRemoteViews(context: Context, state: JSONObject?): RemoteViews {
            val ml = state?.optInt("waterTodayMl", 0) ?: 0
            val goal = max(500, state?.optInt("waterGoalMl", 2000) ?: 2000)
            val pct = min(100, ((ml.toDouble() / goal) * 100.0).roundToInt())
            val streak = CloudSync.getWaterStreak(state)

            val rv = RemoteViews(context.packageName, R.layout.widget_water)
            rv.setImageViewBitmap(R.id.w_water_title, WidgetArt.headerBitmap(context, "💧", "WIDGET ÁGUA DIÁRIA", "#FACC15", 580, 56))
            rv.setImageViewBitmap(R.id.w_water_open, WidgetArt.openChipBitmap(context, "Abrir App ↗", 196, 52))
            rv.setImageViewBitmap(R.id.w_water_streak, WidgetArt.streakBadgeBitmap(context, streak, 580, 62))
            rv.setImageViewBitmap(R.id.w_water_glass_f0, WidgetArt.drawWaterGlass(context, pct, ml, 0))
            rv.setImageViewBitmap(R.id.w_water_glass_f1, WidgetArt.drawWaterGlass(context, pct, ml, 1))
            rv.setImageViewBitmap(R.id.w_btn_200, WidgetArt.pixelButtonBitmap(context, "", "+200 ml", "#0284C7", 252, 78, 21f))
            rv.setImageViewBitmap(R.id.w_btn_400, WidgetArt.pixelButtonBitmap(context, "", "+400 ml", "#16A34A", 252, 78, 21f))
            rv.setImageViewBitmap(R.id.w_btn_500, WidgetArt.pixelButtonBitmap(context, "", "+500 ml", "#16A34A", 252, 78, 21f))

            val msgText = if (ml >= goal) "✅ Meta batida! ($ml/$goal ml)" else "Faltam ${goal - ml} ml para a meta ($goal ml)"
            rv.setImageViewBitmap(
                R.id.w_water_msg,
                WidgetArt.helperCenteredBitmap(context, msgText, if (ml >= goal) "#4ADE80" else "#A69EC9", 780, 46, 32f)
            )

            rv.setOnClickPendingIntent(R.id.w_water_title, openAppIntent(context, "health", 9))
            rv.setOnClickPendingIntent(R.id.w_water_open, openAppIntent(context, "health", 10))
            rv.setOnClickPendingIntent(R.id.w_water_flipper, openAppIntent(context, "health", 11))
            rv.setOnClickPendingIntent(R.id.w_btn_200, broadcastIntent(context, WaterWidgetProvider::class.java, ACTION_WATER_200, 200))
            rv.setOnClickPendingIntent(R.id.w_btn_400, broadcastIntent(context, WaterWidgetProvider::class.java, ACTION_WATER_400, 400))
            rv.setOnClickPendingIntent(R.id.w_btn_500, broadcastIntent(context, WaterWidgetProvider::class.java, ACTION_WATER_500, 500))
            bindNavBar(context, rv, 100)
            return rv
        }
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
        val rv = buildRemoteViews(context, state)
        for (id in ids) mgr.updateAppWidget(id, rv)
    }
}

// ===== 2. WIDGET MODO ROYAL (1:1 com widget-royal.html) =====
class RoyalWidgetProvider : AppWidgetProvider() {
    companion object {
        fun buildRemoteViews(context: Context, state: JSONObject?): RemoteViews {
            val royal = CloudSync.calcRoyalSummary(state)
            val rv = RemoteViews(context.packageName, R.layout.widget_royal)

            rv.setImageViewBitmap(R.id.w_royal_title, WidgetArt.headerBitmap(context, "👑", "WIDGET MODO ROYAL", "#F87171", 570, 56))
            rv.setImageViewBitmap(R.id.w_royal_open, WidgetArt.openChipBitmap(context, "Abrir Royal ↗", 210, 52))

            val bannerBmp = if (royal == null) {
                WidgetArt.royalBannerBitmap(context, "INATIVO", "ABRA O APP E INICIE O MODO ROYAL")
            } else {
                WidgetArt.royalBannerBitmap(
                    context,
                    if (royal.daysLeft == 0) "DIA FINAL!" else "FALTAM ${royal.daysLeft} DIAS",
                    "PRAZO: ${royal.deadlineDate} • SEMANA ${royal.currentWeek}/${royal.totalWeeks}"
                )
            }
            rv.setImageViewBitmap(R.id.w_royal_banner, bannerBmp)
            rv.setImageViewBitmap(R.id.w_royal_start, WidgetArt.statBoxBitmap(context, "INÍCIO", if (royal != null) String.format(Locale.US, "%.1fkg", royal.startWeight) else "--"))
            rv.setImageViewBitmap(R.id.w_royal_cur, WidgetArt.statBoxBitmap(context, "ATUAL", if (royal != null) String.format(Locale.US, "%.1fkg", royal.currentWeight) else "--"))
            rv.setImageViewBitmap(R.id.w_royal_goal, WidgetArt.statBoxBitmap(context, "OBJETIVO", if (royal != null) String.format(Locale.US, "%.1fkg", royal.targetWeight) else "--"))
            rv.setImageViewBitmap(
                R.id.w_royal_prog,
                WidgetArt.progressBarBitmap(
                    context,
                    royal?.progressPct ?: 0,
                    "Progresso",
                    if (royal != null) String.format(Locale.US, "%d%% (-%.2f kg)", royal.progressPct, royal.actualLoss) else "0%"
                )
            )
            rv.setImageViewBitmap(
                R.id.w_royal_meta,
                WidgetArt.helperCenteredBitmap(
                    context,
                    if (royal != null) String.format(Locale.US, "Meta da semana: -%.2f kg • Barreira do Boss: %d%%", royal.thisWeekTarget, royal.bossBarrierPct) else "Meta desta semana: -- kg",
                    "#A69EC9", 780, 46, 30f
                )
            )

            rv.setOnClickPendingIntent(R.id.w_royal_title, openAppIntent(context, "rank", 19))
            rv.setOnClickPendingIntent(R.id.w_royal_open, openAppIntent(context, "rank", 20))
            rv.setOnClickPendingIntent(R.id.w_royal_banner, openAppIntent(context, "rank", 21))
            bindNavBar(context, rv, 210)
            return rv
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
        val ids = mgr.getAppWidgetIds(ComponentName(context, RoyalWidgetProvider::class.java))
        if (ids.isEmpty()) return
        val rv = buildRemoteViews(context, state)
        for (id in ids) mgr.updateAppWidget(id, rv)
    }
}

// ===== 3. WIDGET MISSÕES DIÁRIAS (1:1 com widget-missions.html + Herói real animado & interativo!) =====
class MissionsWidgetProvider : AppWidgetProvider() {
    companion object {
        const val ACTION_HERO_HOP = "com.healthyquest.rpg.ACTION_HERO_HOP"

        fun buildRemoteViews(context: Context, state: JSONObject?): RemoteViews {
            val name = state?.optString("name", "Herói") ?: "Herói"
            val lv = state?.optInt("level", 1) ?: 1
            val tier = CloudSync.getHeroTier(lv)
            val energy = state?.optInt("energy", 2) ?: 2
            val streak = state?.optInt("streakWeeks", 0) ?: 0
            val goalMl = max(500, state?.optInt("waterGoalMl", 2000) ?: 2000)
            val royal = CloudSync.calcRoyalSummary(state)
            val dq = state?.optJSONObject("dailyQuests")
            val jumping = CloudSync.isHeroJumping(context)

            val rv = RemoteViews(context.packageName, R.layout.widget_missions)
            rv.setImageViewBitmap(R.id.w_mis_title, WidgetArt.headerBitmap(context, "📜", "MISSÕES DIÁRIAS", "#FACC15", 580, 56))
            rv.setImageViewBitmap(R.id.w_mis_open, WidgetArt.openChipBitmap(context, "Abrir App ↗", 196, 52))

            // 2 quadros de animação viva (idle bobbing 1.4s ou pulo alto ao tocar no herói!)
            rv.setImageViewBitmap(R.id.w_mis_hero_f0, WidgetArt.drawHeroStageBitmap(state, if (jumping) -18f else 0f))
            rv.setImageViewBitmap(R.id.w_mis_hero_f1, WidgetArt.drawHeroStageBitmap(state, -8f))

            rv.setImageViewBitmap(
                R.id.w_mis_info,
                WidgetArt.heroInfoBitmap(
                    context,
                    "$name (${tier.rank})",
                    "Nv $lv • ⚡ $energy/4 • 🔥 ${streak}s",
                    if (royal != null) "👑 Dragão do Sedentarismo em ${royal.daysLeft} dias (${royal.progressPct}%)" else "👑 Modo Royal inativo"
                )
            )

            rv.setImageViewBitmap(R.id.w_mis_q1, WidgetArt.questItemBitmap(context, dq?.optBoolean("workout") == true, "Fazer 1 sessão de treino hoje", "+20 XP"))
            rv.setImageViewBitmap(R.id.w_mis_q2, WidgetArt.questItemBitmap(context, dq?.optBoolean("water") == true, "Bater meta de água ($goalMl ml)", "+25 XP"))
            rv.setImageViewBitmap(R.id.w_mis_q3, WidgetArt.questItemBitmap(context, dq?.optBoolean("recipe") == true, "Fazer 1 receita BR fit", "+15 XP"))
            rv.setImageViewBitmap(R.id.w_mis_q4, WidgetArt.questItemBitmap(context, dq?.optBoolean("battle") == true, "Vencer 1 fase do Mapa", "+15 XP"))

            // Interatividade completa: tocar no Herói faz ele pular; tocar em cada missão abre a aba correspondente!
            rv.setOnClickPendingIntent(R.id.w_mis_title, openAppIntent(context, "hero", 29))
            rv.setOnClickPendingIntent(R.id.w_mis_open, openAppIntent(context, "hero", 30))
            rv.setOnClickPendingIntent(R.id.w_mis_hero_flipper, broadcastIntent(context, MissionsWidgetProvider::class.java, ACTION_HERO_HOP, 31))
            rv.setOnClickPendingIntent(R.id.w_mis_info, openAppIntent(context, "hero", 32))
            rv.setOnClickPendingIntent(R.id.w_mis_q1, openAppIntent(context, "workouts", 33))
            rv.setOnClickPendingIntent(R.id.w_mis_q2, openAppIntent(context, "health", 34))
            rv.setOnClickPendingIntent(R.id.w_mis_q3, openAppIntent(context, "health", 35))
            rv.setOnClickPendingIntent(R.id.w_mis_q4, openAppIntent(context, "battle", 36))
            bindNavBar(context, rv, 310)
            return rv
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_HERO_HOP) {
            CloudSync.triggerHeroJump(context)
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
        val rv = buildRemoteViews(context, state)
        for (id in ids) mgr.updateAppWidget(id, rv)
    }
}

// ===== 4. WIDGET TREINO & COMBO (1:1 com widget-workout.html, Image 3!) =====
class WorkoutWidgetProvider : AppWidgetProvider() {
    companion object {
        const val ACTION_TYPE_PREV = "com.healthyquest.rpg.WRK_TYPE_PREV"
        const val ACTION_TYPE_NEXT = "com.healthyquest.rpg.WRK_TYPE_NEXT"
        const val ACTION_SET_MIN = "com.healthyquest.rpg.WRK_SET_MIN"
        const val ACTION_ADD_COMBO = "com.healthyquest.rpg.WRK_ADD_COMBO"
        const val ACTION_POP_COMBO = "com.healthyquest.rpg.WRK_POP_COMBO"
        const val ACTION_SUBMIT = "com.healthyquest.rpg.WRK_SUBMIT"

        fun buildRemoteViews(context: Context, state: JSONObject?): RemoteViews {
            val locked = CloudSync.hasTrainedToday(state)
            val streak = state?.optInt("streakWeeks", 0) ?: 0
            val typeIdx = CloudSync.getDraftTypeIdx(context)
            val opt = CloudSync.WORKOUT_OPTIONS[typeIdx]
            val mins = CloudSync.getDraftMinutes(context)
            val combo = CloudSync.getDraftCombo(context)
            val activeEntries = if (combo.isNotEmpty()) combo else listOf(ComboEntry(typeIdx, mins))
            val prev = CloudSync.calcSessionPreview(activeEntries, streak)

            val rv = RemoteViews(context.packageName, R.layout.widget_workout)
            rv.setImageViewBitmap(R.id.w_wrk_title, WidgetArt.headerBitmap(context, "🏋️", "TREINO & COMBO", "#FACC15", 580, 56))
            rv.setImageViewBitmap(R.id.w_wrk_open, WidgetArt.openChipBitmap(context, "Abrir App ↗", 196, 52))

            rv.setImageViewBitmap(R.id.w_wrk_type_lbl, WidgetArt.workoutLabelBitmap(context, 230, 68))
            rv.setImageViewBitmap(R.id.w_wrk_type_box, WidgetArt.workoutSelectBoxBitmap(context, opt.icon, opt.name, 540, 68))

            rv.setImageViewBitmap(R.id.w_wrk_dur_hdr, WidgetArt.durationHeaderBitmap(context, mins, 780, 46))
            rv.setImageViewBitmap(R.id.w_wrk_slider_img, WidgetArt.durationSliderBitmap(mins, 780, 46))

            rv.setImageViewBitmap(
                R.id.w_wrk_add_combo,
                WidgetArt.pixelButtonBitmap(context, "➕", "ADICIONAR AO COMBO", if (locked) "#473F70" else "#D97706", 780, 74, 20f)
            )
            rv.setImageViewBitmap(R.id.w_wrk_combo_text, WidgetArt.comboListBitmap(context, combo, 780, 76))
            rv.setImageViewBitmap(R.id.w_wrk_preview, WidgetArt.xpPreviewBoxBitmap(context, locked, prev, 780, 74))

            rv.setImageViewBitmap(
                R.id.w_wrk_submit,
                WidgetArt.pixelButtonBitmap(
                    context,
                    if (locked) "✅" else "⚔️",
                    if (locked) "SESSÃO DE HOJE CONCLUÍDA" else "REGISTRAR SESSÃO DE HOJE!",
                    if (locked) "#334155" else "#16A34A",
                    780, 76, 19f
                )
            )

            val helperMsg = if (locked) {
                "✅ Sessão de hoje salva na nuvem! Bom descanso."
            } else {
                "Registre 1 sessão (com ou sem combo) direto da tela inicial!"
            }
            rv.setImageViewBitmap(
                R.id.w_wrk_msg,
                WidgetArt.helperCenteredBitmap(context, helperMsg, if (locked) "#4ADE80" else "#A69EC9", 780, 46, 29f)
            )

            rv.setOnClickPendingIntent(R.id.w_wrk_root, openAppIntent(context, "workouts", 38))
            rv.setOnClickPendingIntent(R.id.w_wrk_title, openAppIntent(context, "workouts", 39))
            rv.setOnClickPendingIntent(R.id.w_wrk_open, openAppIntent(context, "workouts", 40))
            rv.setOnClickPendingIntent(R.id.w_wrk_msg, openAppIntent(context, "workouts", 48))
            rv.setOnClickPendingIntent(R.id.w_wrk_type_prev, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_TYPE_PREV, 41))
            rv.setOnClickPendingIntent(R.id.w_wrk_type_next, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_TYPE_NEXT, 42))

            val sliderZones = listOf(
                R.id.w_wrk_s15 to 15,
                R.id.w_wrk_s30 to 30,
                R.id.w_wrk_s45 to 45,
                R.id.w_wrk_s60 to 60,
                R.id.w_wrk_s75 to 75,
                R.id.w_wrk_s90 to 90,
                R.id.w_wrk_s105 to 105,
                R.id.w_wrk_s120 to 120
            )
            sliderZones.forEachIndexed { idx, (viewId, mVal) ->
                rv.setOnClickPendingIntent(
                    viewId,
                    broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_SET_MIN, 50 + idx, mVal)
                )
            }

            rv.setOnClickPendingIntent(R.id.w_wrk_add_combo, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_ADD_COMBO, 60))
            rv.setOnClickPendingIntent(R.id.w_wrk_combo_text, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_POP_COMBO, 61))
            rv.setOnClickPendingIntent(R.id.w_wrk_submit, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_SUBMIT, 62))
            bindNavBar(context, rv, 410)
            return rv
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        when (intent.action) {
            ACTION_TYPE_PREV -> { CloudSync.cycleDraftType(context, -1); updateViews(context, CloudSync.getCachedState(context)) }
            ACTION_TYPE_NEXT -> { CloudSync.cycleDraftType(context, 1); updateViews(context, CloudSync.getCachedState(context)) }
            ACTION_SET_MIN -> {
                val m = intent.getIntExtra("mins", intent.data?.lastPathSegment?.toIntOrNull() ?: 30)
                CloudSync.setDraftMinutes(context, m)
                updateViews(context, CloudSync.getCachedState(context))
            }
            ACTION_ADD_COMBO -> { CloudSync.addCurrentToCombo(context); updateViews(context, CloudSync.getCachedState(context)) }
            ACTION_POP_COMBO -> { CloudSync.popOrClearDraftCombo(context); updateViews(context, CloudSync.getCachedState(context)) }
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
        val rv = buildRemoteViews(context, state)
        for (id in ids) mgr.updateAppWidget(id, rv)
    }
}
