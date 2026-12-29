package com.healthyquest.rpg

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.widget.RemoteViews
import org.json.JSONObject
import java.util.Locale
import java.util.concurrent.Executors
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

private val widgetExecutor = Executors.newSingleThreadExecutor()

private fun isCompactHeight(options: Bundle?): Boolean {
    val minH = options?.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 280) ?: 280
    return minH in 1 until 210
}

private fun isCompactWidget(mgr: AppWidgetManager, widgetId: Int): Boolean =
    isCompactHeight(mgr.getAppWidgetOptions(widgetId))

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
    rv.setImageViewBitmap(R.id.wnav_hero, WidgetArt.navTileBitmap(context, "hero", "Herói"))
    rv.setImageViewBitmap(R.id.wnav_royal, WidgetArt.navTileBitmap(context, "royal", "Royal"))
    rv.setImageViewBitmap(R.id.wnav_workouts, WidgetArt.navTileBitmap(context, "workouts", "Treinos"))
    rv.setImageViewBitmap(R.id.wnav_battle, WidgetArt.navTileBitmap(context, "battle", "Mapa"))
    rv.setImageViewBitmap(R.id.wnav_health, WidgetArt.navTileBitmap(context, "health", "Saúde"))
    rv.setImageViewBitmap(R.id.wnav_config, WidgetArt.navTileBitmap(context, "config", "Config"))

    rv.setOnClickPendingIntent(R.id.wnav_hero, openAppIntent(context, "hero", baseCode + 1))
    rv.setOnClickPendingIntent(R.id.wnav_royal, openAppIntent(context, "rank", baseCode + 2))
    rv.setOnClickPendingIntent(R.id.wnav_workouts, openAppIntent(context, "workouts", baseCode + 3))
    rv.setOnClickPendingIntent(R.id.wnav_battle, openAppIntent(context, "battle", baseCode + 4))
    rv.setOnClickPendingIntent(R.id.wnav_health, openAppIntent(context, "health", baseCode + 5))
    rv.setOnClickPendingIntent(R.id.wnav_config, openAppIntent(context, "config", baseCode + 6))
}

private fun bindHero4Frames(
    rv: RemoteViews,
    state: JSONObject?,
    jumping: Boolean,
    id0: Int,
    id1: Int,
    id2: Int,
    id3: Int
) {
    val mood = WidgetArt.computeHeroMood(state)
    val ids = intArrayOf(id0, id1, id2, id3)
    if (jumping) {
        val isWeak = mood.id == "dehydrated" || mood.id == "sluggish"
        val ys = when {
            isWeak -> floatArrayOf(-8f, -3f, 2f, 2f)
            mood.id == "supercharged" -> floatArrayOf(-24f, -14f, -4f, 0f)
            else -> floatArrayOf(-16f, -8f, -2f, 0f)
        }
        val rots = if (mood.id == "supercharged") floatArrayOf(-5f, 5f, 0f, 0f) else floatArrayOf(0f, 0f, 0f, 0f)
        val scs = if (mood.id == "supercharged") floatArrayOf(1.10f, 1.06f, 1.02f, 1f) else floatArrayOf(1f, 1f, 1f, 1f)
        for (i in 0..3) {
            rv.setImageViewBitmap(ids[i], WidgetArt.drawHeroStageBitmap(state, ys[i], i, rots[i], scs[i], scs[i]))
        }
        return
    }
    // Movimento 1:1 com @keyframes de extras.css para cada um dos 5 humores!
    when (mood.id) {
        "dehydrated" -> {
            // hqHeroDehydrated: caído/encolhido (y: 2->4->4->2, scaleY: 0.95->0.92, scaleX: 1.03->1.05)
            rv.setImageViewBitmap(id0, WidgetArt.drawHeroStageBitmap(state, 2f, 0, 0f, 1.03f, 0.95f))
            rv.setImageViewBitmap(id1, WidgetArt.drawHeroStageBitmap(state, 4f, 1, 0f, 1.05f, 0.92f))
            rv.setImageViewBitmap(id2, WidgetArt.drawHeroStageBitmap(state, 4f, 2, 0f, 1.05f, 0.92f))
            rv.setImageViewBitmap(id3, WidgetArt.drawHeroStageBitmap(state, 2f, 3, 0f, 1.03f, 0.95f))
        }
        "sluggish" -> {
            // hqHeroSluggish: balanço lento e sonolento (-2.5deg <-> +2.5deg)
            rv.setImageViewBitmap(id0, WidgetArt.drawHeroStageBitmap(state, 1f, 0, -2.5f, 1f, 1f))
            rv.setImageViewBitmap(id1, WidgetArt.drawHeroStageBitmap(state, 2f, 1, 0f, 1f, 1f))
            rv.setImageViewBitmap(id2, WidgetArt.drawHeroStageBitmap(state, 2f, 2, 2.5f, 1f, 1f))
            rv.setImageViewBitmap(id3, WidgetArt.drawHeroStageBitmap(state, 1f, 3, 0f, 1f, 1f))
        }
        "pumped" -> {
            // hqHeroPumped: saltito energético (0 -> -7px, scale 1.03)
            rv.setImageViewBitmap(id0, WidgetArt.drawHeroStageBitmap(state, 0f, 0, 0f, 1f, 1f))
            rv.setImageViewBitmap(id1, WidgetArt.drawHeroStageBitmap(state, -7f, 1, 0f, 1.03f, 1.03f))
            rv.setImageViewBitmap(id2, WidgetArt.drawHeroStageBitmap(state, 0f, 2, 0f, 1f, 1f))
            rv.setImageViewBitmap(id3, WidgetArt.drawHeroStageBitmap(state, -6f, 3, 0f, 1.03f, 1.03f))
        }
        "supercharged" -> {
            // hqHeroSuper: levitação heroica (0 -> -10px -> -4px -> -1px, scale 1.05)
            rv.setImageViewBitmap(id0, WidgetArt.drawHeroStageBitmap(state, 0f, 0, 0f, 1f, 1f))
            rv.setImageViewBitmap(id1, WidgetArt.drawHeroStageBitmap(state, -10f, 1, 0f, 1.05f, 1.05f))
            rv.setImageViewBitmap(id2, WidgetArt.drawHeroStageBitmap(state, -4f, 2, 0f, 1.02f, 1.02f))
            rv.setImageViewBitmap(id3, WidgetArt.drawHeroStageBitmap(state, -1f, 3, 0f, 1.01f, 1.01f))
        }
        else -> {
            // mood-normal: respiração suave (bob 0 -> -4px)
            rv.setImageViewBitmap(id0, WidgetArt.drawHeroStageBitmap(state, 0f, 0, 0f, 1f, 1f))
            rv.setImageViewBitmap(id1, WidgetArt.drawHeroStageBitmap(state, -4f, 1, 0f, 1f, 1f))
            rv.setImageViewBitmap(id2, WidgetArt.drawHeroStageBitmap(state, 0f, 2, 0f, 1f, 1f))
            rv.setImageViewBitmap(id3, WidgetArt.drawHeroStageBitmap(state, -3f, 3, 0f, 1f, 1f))
        }
    }
}

fun refreshAllWidgets(context: Context) {
    val mgr = AppWidgetManager.getInstance(context)
    val providers = listOf(
        WaterWidgetProvider::class.java,
        RoyalWidgetProvider::class.java,
        GroupRoyalWidgetProvider::class.java,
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

// ===== 1. WIDGET ÁGUA (4x4 completo + 4x2 compacto adaptativo) =====
class WaterWidgetProvider : AppWidgetProvider() {
    companion object {
        const val ACTION_WATER_200 = "com.healthyquest.rpg.ACTION_WATER_200"
        const val ACTION_WATER_400 = "com.healthyquest.rpg.ACTION_WATER_400"
        const val ACTION_WATER_500 = "com.healthyquest.rpg.ACTION_WATER_500"

        fun buildRemoteViews(context: Context, state: JSONObject?, compact: Boolean = false): RemoteViews {
            val ml = state?.optInt("waterTodayMl", 0) ?: 0
            val goal = max(500, state?.optInt("waterGoalMl", 2000) ?: 2000)
            val pct = min(100, ((ml.toDouble() / goal) * 100.0).roundToInt())
            val streak = CloudSync.getWaterStreak(state)

            val layoutId = if (compact) R.layout.widget_water_compact else R.layout.widget_water
            val rv = RemoteViews(context.packageName, layoutId)
            rv.setImageViewBitmap(R.id.w_water_title, WidgetArt.headerBitmap(context, "health", "ÁGUA DIÁRIA", "#FACC15", 520, 56))
            rv.setImageViewBitmap(R.id.w_water_streak, WidgetArt.streakBadgeBitmap(context, streak, 560, 60))
            rv.setImageViewBitmap(R.id.w_water_glass_f0, WidgetArt.drawWaterGlass(context, pct, ml, 0))
            rv.setImageViewBitmap(R.id.w_water_glass_f1, WidgetArt.drawWaterGlass(context, pct, ml, 1))
            rv.setImageViewBitmap(R.id.w_btn_200, WidgetArt.pixelButtonBitmap(context, "", "+200 ml", "#0284C7", 252, 78, 21f))
            rv.setImageViewBitmap(R.id.w_btn_400, WidgetArt.pixelButtonBitmap(context, "", "+400 ml", "#16A34A", 252, 78, 21f))
            rv.setImageViewBitmap(R.id.w_btn_500, WidgetArt.pixelButtonBitmap(context, "", "+500 ml", "#16A34A", 252, 78, 21f))

            val msgText = if (ml >= goal) "Meta batida! ($ml/$goal ml)" else "Faltam ${goal - ml} ml para a meta ($goal ml)"
            rv.setImageViewBitmap(
                R.id.w_water_msg,
                WidgetArt.helperCenteredBitmap(context, msgText, if (ml >= goal) "#4ADE80" else "#A69EC9", 780, 46, 32f)
            )

            rv.setOnClickPendingIntent(R.id.w_water_root, openAppIntent(context, "health", 8))
            rv.setOnClickPendingIntent(R.id.w_water_title, openAppIntent(context, "health", 9))
            rv.setOnClickPendingIntent(R.id.w_water_flipper, openAppIntent(context, "health", 11))
            rv.setOnClickPendingIntent(R.id.w_btn_200, broadcastIntent(context, WaterWidgetProvider::class.java, ACTION_WATER_200, 200))
            rv.setOnClickPendingIntent(R.id.w_btn_400, broadcastIntent(context, WaterWidgetProvider::class.java, ACTION_WATER_400, 400))
            rv.setOnClickPendingIntent(R.id.w_btn_500, broadcastIntent(context, WaterWidgetProvider::class.java, ACTION_WATER_500, 500))
            if (!compact) bindNavBar(context, rv, 100)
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

    override fun onAppWidgetOptionsChanged(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int, newOptions: Bundle) {
        val rv = buildRemoteViews(context, CloudSync.getCachedState(context), isCompactHeight(newOptions))
        appWidgetManager.updateAppWidget(appWidgetId, rv)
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
        for (id in ids) {
            mgr.updateAppWidget(id, buildRemoteViews(context, state, isCompactWidget(mgr, id)))
        }
    }
}

// ===== 2. WIDGET MODO ROYAL (4x4 completo + 4x2 compacto adaptativo) =====
class RoyalWidgetProvider : AppWidgetProvider() {
    companion object {
        fun buildRemoteViews(context: Context, state: JSONObject?, compact: Boolean = false): RemoteViews {
            val royal = CloudSync.calcRoyalSummary(state)
            val layoutId = if (compact) R.layout.widget_royal_compact else R.layout.widget_royal
            val rv = RemoteViews(context.packageName, layoutId)

            if (!compact) {
                rv.setImageViewBitmap(R.id.w_royal_title, WidgetArt.headerBitmap(context, "royal", "MODO ROYAL", "#F87171", 570, 56))
            }

            val bannerBmp = if (royal == null) {
                WidgetArt.royalBannerBitmap(context, "INATIVO", "Trace sua meta no Modo Royal")
            } else {
                val objTxt = if (!royal.groupName.isNullOrBlank()) {
                    "Grupo ${royal.groupName} (${royal.groupMembers}/10) • Barreira ${royal.groupBarrierPct}%"
                } else if (royal.daysLeft == 0 || royal.progressPct >= 85) {
                    "Derrote o Dragão do Sedentarismo"
                } else {
                    String.format(Locale.US, "Meta: -%.2f kg nesta semana", royal.thisWeekTarget)
                }
                WidgetArt.royalBannerBitmap(
                    context,
                    if (royal.daysLeft == 0) "DIA FINAL!" else "${royal.daysLeft}",
                    objTxt
                )
            }
            rv.setImageViewBitmap(R.id.w_royal_banner, bannerBmp)
            rv.setImageViewBitmap(
                R.id.w_royal_start,
                WidgetArt.statBoxBitmap(context, "INÍCIO", if (royal != null) String.format(Locale.US, "%.1fkg", royal.startWeight) else "--")
            )
            rv.setImageViewBitmap(
                R.id.w_royal_cur,
                WidgetArt.statBoxBitmap(context, "ATUAL", if (royal != null) String.format(Locale.US, "%.1fkg", royal.currentWeight) else "--", borderHex = "#FACC15", bgHex = "#242033", valHex = "#FEF08A")
            )
            rv.setImageViewBitmap(
                R.id.w_royal_goal,
                WidgetArt.statBoxBitmap(context, "META", if (royal != null) String.format(Locale.US, "%.1fkg", royal.targetWeight) else "--", borderHex = "#4ADE80", bgHex = "#14251E", valHex = "#86EFAC")
            )
            rv.setImageViewBitmap(
                R.id.w_royal_prog,
                WidgetArt.progressBarBitmap(
                    context,
                    royal?.progressPct ?: 0,
                    "Progresso",
                    if (royal != null) String.format(Locale.US, "%d%% (-%.2f kg)", royal.progressPct, royal.actualLoss) else "0%"
                )
            )
            if (!compact) {
                rv.setImageViewBitmap(
                    R.id.w_royal_meta,
                    WidgetArt.helperCenteredBitmap(
                        context,
                        when {
                            royal == null -> "Meta desta semana: -- kg"
                            !royal.groupName.isNullOrBlank() -> String.format(Locale.US, "Grupo %s (%d/10) • Barreira Coletiva: %d%%", royal.groupName, royal.groupMembers, royal.groupBarrierPct)
                            else -> String.format(Locale.US, "Meta da semana: -%.2f kg • Barreira do Dragão: %d%%", royal.thisWeekTarget, royal.bossBarrierPct)
                        },
                        "#A69EC9", 780, 46, 30f
                    )
                )
                rv.setOnClickPendingIntent(R.id.w_royal_title, openAppIntent(context, "rank", 19))
                bindNavBar(context, rv, 210)
            }

            rv.setOnClickPendingIntent(R.id.w_royal_root, openAppIntent(context, "rank", 20))
            rv.setOnClickPendingIntent(R.id.w_royal_banner, openAppIntent(context, "rank", 21))
            return rv
        }
    }

    override fun onAppWidgetOptionsChanged(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int, newOptions: Bundle) {
        val rv = buildRemoteViews(context, CloudSync.getCachedState(context), isCompactHeight(newOptions))
        appWidgetManager.updateAppWidget(appWidgetId, rv)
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
        for (id in ids) {
            mgr.updateAppWidget(id, buildRemoteViews(context, state, isCompactWidget(mgr, id)))
        }
    }
}

// ===== 3. WIDGET MISSÕES DIÁRIAS (4x4 completo + 4x2 compacto + Herói 4 frames & 5 humores!) =====
class MissionsWidgetProvider : AppWidgetProvider() {
    companion object {
        const val ACTION_HERO_HOP = "com.healthyquest.rpg.ACTION_HERO_HOP"

        fun buildRemoteViews(context: Context, state: JSONObject?, compact: Boolean = false): RemoteViews {
            val name = state?.optString("name", "Herói") ?: "Herói"
            val lv = state?.optInt("level", 1) ?: 1
            val tier = CloudSync.getHeroTier(lv)
            val energy = state?.optInt("energy", 2) ?: 2
            val goalMl = max(500, state?.optInt("waterGoalMl", 2000) ?: 2000)
            val royal = CloudSync.calcRoyalSummary(state)
            val dq = state?.optJSONObject("dailyQuests")
            val jumping = CloudSync.isHeroJumping(context)
            val mood = WidgetArt.computeHeroMood(state)

            val layoutId = if (compact) R.layout.widget_missions_compact else R.layout.widget_missions
            val rv = RemoteViews(context.packageName, layoutId)

            if (!compact) {
                rv.setImageViewBitmap(R.id.w_mis_title, WidgetArt.headerBitmap(context, "scroll", "MISSÕES DIÁRIAS", "#FACC15", 580, 56))
            }

            bindHero4Frames(rv, state, jumping, R.id.w_mis_hero_f0, R.id.w_mis_hero_f1, R.id.w_mis_hero_f2, R.id.w_mis_hero_f3)

            rv.setImageViewBitmap(
                R.id.w_mis_info,
                WidgetArt.heroInfoBitmap(
                    context,
                    "$name (${tier.rank})",
                    lv,
                    energy,
                    mood,
                    if (royal != null) "Dragão do Sedentarismo em ${royal.daysLeft} dias (${royal.progressPct}%)" else "Modo Royal inativo"
                )
            )

            rv.setImageViewBitmap(R.id.w_mis_q1, WidgetArt.questItemBitmap(context, dq?.optBoolean("workout") == true, "Fazer 1 sessão de treino hoje", "+20 XP"))
            rv.setImageViewBitmap(R.id.w_mis_q2, WidgetArt.questItemBitmap(context, dq?.optBoolean("water") == true, "Bater meta de água ($goalMl ml)", "+25 XP"))
            if (!compact) {
                rv.setImageViewBitmap(R.id.w_mis_q3, WidgetArt.questItemBitmap(context, dq?.optBoolean("recipe") == true, "Fazer 1 receita fit", "+15 XP"))
                rv.setImageViewBitmap(R.id.w_mis_q4, WidgetArt.questItemBitmap(context, dq?.optBoolean("battle") == true, "Vencer 1 fase do Mapa", "+15 XP"))
                rv.setOnClickPendingIntent(R.id.w_mis_title, openAppIntent(context, "hero", 29))
                rv.setOnClickPendingIntent(R.id.w_mis_q3, openAppIntent(context, "health", 35))
                rv.setOnClickPendingIntent(R.id.w_mis_q4, openAppIntent(context, "battle", 36))
                bindNavBar(context, rv, 310)
            }

            rv.setOnClickPendingIntent(R.id.w_mis_root, openAppIntent(context, "hero", 30))
            rv.setOnClickPendingIntent(R.id.w_mis_hero_flipper, broadcastIntent(context, MissionsWidgetProvider::class.java, ACTION_HERO_HOP, 31))
            rv.setOnClickPendingIntent(R.id.w_mis_info, openAppIntent(context, "hero", 32))
            rv.setOnClickPendingIntent(R.id.w_mis_q1, openAppIntent(context, "workouts", 33))
            rv.setOnClickPendingIntent(R.id.w_mis_q2, openAppIntent(context, "health", 34))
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

    override fun onAppWidgetOptionsChanged(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int, newOptions: Bundle) {
        val rv = buildRemoteViews(context, CloudSync.getCachedState(context), isCompactHeight(newOptions))
        appWidgetManager.updateAppWidget(appWidgetId, rv)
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
        for (id in ids) {
            mgr.updateAppWidget(id, buildRemoteViews(context, state, isCompactWidget(mgr, id)))
        }
    }
}

// ===== 4. WIDGET TREINO HÍBRIDO (4x4 completo + 4x2 compacto, sem herói) =====
class WorkoutWidgetProvider : AppWidgetProvider() {
    companion object {
        const val ACTION_TYPE_PREV = "com.healthyquest.rpg.WRK_TYPE_PREV"
        const val ACTION_TYPE_NEXT = "com.healthyquest.rpg.WRK_TYPE_NEXT"
        const val ACTION_SET_MIN = "com.healthyquest.rpg.WRK_SET_MIN"
        const val ACTION_ADD_COMBO = "com.healthyquest.rpg.WRK_ADD_COMBO"
        const val ACTION_POP_COMBO = "com.healthyquest.rpg.WRK_POP_COMBO"
        const val ACTION_SUBMIT = "com.healthyquest.rpg.WRK_SUBMIT"

        fun buildRemoteViews(context: Context, state: JSONObject?, compact: Boolean = false): RemoteViews {
            val locked = CloudSync.hasTrainedToday(state)
            val streak = state?.optInt("streakWeeks", 0) ?: 0
            val typeIdx = CloudSync.getDraftTypeIdx(context)
            val opt = CloudSync.WORKOUT_OPTIONS[typeIdx]
            val mins = CloudSync.getDraftMinutes(context)
            val combo = CloudSync.getDraftCombo(context)
            val activeEntries = if (combo.isNotEmpty()) combo else listOf(ComboEntry(typeIdx, mins))
            val prev = CloudSync.calcSessionPreview(activeEntries, streak)

            val layoutId = if (compact) R.layout.widget_workout_compact else R.layout.widget_workout
            val rv = RemoteViews(context.packageName, layoutId)

            rv.setImageViewBitmap(
                R.id.w_wrk_title,
                WidgetArt.headerBitmap(context, "workouts", if (compact) "TREINO (${mins}m)" else "TREINO HÍBRIDO", "#FACC15", if (compact) 360 else 580, 56)
            )

            rv.setImageViewBitmap(R.id.w_wrk_type_box, WidgetArt.workoutSelectBoxBitmap(context, opt.icon, opt.name, 540, 68))
            rv.setImageViewBitmap(R.id.w_wrk_slider_img, WidgetArt.durationSliderBitmap(mins, 780, 46))

            rv.setImageViewBitmap(
                R.id.w_wrk_add_combo,
                WidgetArt.pixelButtonBitmap(
                    context,
                    "plus",
                    if (compact) "HÍBRIDO (${combo.size})" else "ADICIONAR (HÍBRIDO)",
                    if (locked) "#473F70" else "#D97706",
                    if (compact) 320 else 780,
                    74,
                    if (compact) 17f else 20f
                )
            )

            rv.setImageViewBitmap(
                R.id.w_wrk_submit,
                WidgetArt.pixelButtonBitmap(
                    context,
                    if (locked) "check" else "sword",
                    if (locked) (if (compact) "CONCLUÍDO" else "SESSÃO DE HOJE CONCLUÍDA") else (if (compact) "CONCLUIR (+${prev.xp} XP)" else "REGISTRAR SESSÃO DE HOJE!"),
                    if (locked) "#334155" else "#16A34A",
                    if (compact) 440 else 780,
                    76,
                    if (compact) 17f else 19f
                )
            )

            if (!compact) {
                rv.setImageViewBitmap(R.id.w_wrk_type_lbl, WidgetArt.workoutLabelBitmap(context, 230, 68))
                rv.setImageViewBitmap(R.id.w_wrk_dur_hdr, WidgetArt.durationHeaderBitmap(context, mins, 780, 46))
                rv.setImageViewBitmap(R.id.w_wrk_combo_text, WidgetArt.comboListBitmap(context, combo, 780, 76))
                rv.setImageViewBitmap(R.id.w_wrk_preview, WidgetArt.xpPreviewBoxBitmap(context, locked, prev, 780, 74))

                val helperMsg = if (locked) {
                    "Sessão de hoje salva na nuvem! Bom descanso."
                } else {
                    "Registre 1 sessão (simples ou híbrida) direto da tela inicial!"
                }
                rv.setImageViewBitmap(
                    R.id.w_wrk_msg,
                    WidgetArt.helperCenteredBitmap(context, helperMsg, if (locked) "#4ADE80" else "#A69EC9", 780, 46, 29f)
                )
                rv.setOnClickPendingIntent(R.id.w_wrk_msg, openAppIntent(context, "workouts", 48))
                rv.setOnClickPendingIntent(R.id.w_wrk_combo_text, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_POP_COMBO, 61))
                bindNavBar(context, rv, 410)
            }

            rv.setOnClickPendingIntent(R.id.w_wrk_root, openAppIntent(context, "workouts", 38))
            rv.setOnClickPendingIntent(R.id.w_wrk_title, openAppIntent(context, "workouts", 39))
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
            rv.setOnClickPendingIntent(R.id.w_wrk_submit, broadcastIntent(context, WorkoutWidgetProvider::class.java, ACTION_SUBMIT, 62))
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

    override fun onAppWidgetOptionsChanged(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int, newOptions: Bundle) {
        val rv = buildRemoteViews(context, CloudSync.getCachedState(context), isCompactHeight(newOptions))
        appWidgetManager.updateAppWidget(appWidgetId, rv)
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
        for (id in ids) {
            mgr.updateAppWidget(id, buildRemoteViews(context, state, isCompactWidget(mgr, id)))
        }
    }
}

// ===== 5. WIDGET GUILDA ROYAL (CO-OP ATÉ 3 GRUPOS + SPRITES 32-BIT DOS AMIGOS) =====
class GroupRoyalWidgetProvider : AppWidgetProvider() {
    companion object {
        const val ACTION_NEXT_GROUP = "com.healthyquest.rpg.GRP_NEXT_GROUP"

        fun buildRemoteViews(context: Context, state: JSONObject?, group: JSONObject?, compact: Boolean = false): RemoteViews {
            val codes = CloudSync.getGroupCodes(state)
            val layoutId = if (compact) R.layout.widget_royal_group_compact else R.layout.widget_royal_group
            val rv = RemoteViews(context.packageName, layoutId)

            val groupName = group?.optString("name", "")?.takeIf { it.isNotBlank() } ?: "GUILDA ROYAL"
            val memberCount = group?.optJSONArray("members")?.length() ?: 0
            val barrier = group?.optInt("barrierPct", 100) ?: 100
            val avgProg = group?.optInt("avgProgressPct", 0) ?: 0
            val daysLeft = group?.optInt("daysLeft", -1) ?: -1
            val boss = group?.optJSONObject("boss")
            val bossHp = boss?.optInt("hp", 1200) ?: 1200
            val bossMax = boss?.optInt("maxHp", 1200) ?: 1200

            if (!compact) {
                val suffix = if (codes.size > 1) " (${codes.size}x >)" else ""
                rv.setImageViewBitmap(
                    R.id.w_grp_title,
                    WidgetArt.headerBitmap(context, "royal", "GUILDA ROYAL$suffix", "#F87171", 620, 56)
                )
            }

            val bannerBmp = if (group == null) {
                WidgetArt.royalBannerBitmap(context, "INATIVO", "Crie ou entre em um grupo na aba Royal")
            } else {
                WidgetArt.royalBannerBitmap(
                    context,
                    if (daysLeft <= 0) "DIA FINAL!" else "$daysLeft",
                    "$groupName ($memberCount/10) • Média $avgProg%"
                )
            }
            rv.setImageViewBitmap(R.id.w_grp_banner, bannerBmp)
            rv.setImageViewBitmap(R.id.w_grp_heroes, WidgetArt.groupHeroesStripBitmap(context, group, 780, 152))
            rv.setImageViewBitmap(
                R.id.w_grp_barrier,
                WidgetArt.progressBarBitmap(context, barrier, "Barreira Coletiva", "$barrier% (Média $avgProg%)", 780, 84)
            )

            if (!compact) {
                val metaText = if (group == null) {
                    "Até 3 grupos ativos • 10 amigos por grupo"
                } else {
                    "Código: ${group.optString("code", "")} • Dragão: $bossHp/$bossMax HP"
                }
                rv.setImageViewBitmap(
                    R.id.w_grp_meta,
                    WidgetArt.helperCenteredBitmap(context, metaText, "#A69EC9", 780, 44, 29f)
                )
                if (codes.size > 1) {
                    rv.setOnClickPendingIntent(R.id.w_grp_title, broadcastIntent(context, GroupRoyalWidgetProvider::class.java, ACTION_NEXT_GROUP, 70))
                } else {
                    rv.setOnClickPendingIntent(R.id.w_grp_title, openAppIntent(context, "rank", 71))
                }
                bindNavBar(context, rv, 510)
            }

            rv.setOnClickPendingIntent(R.id.w_grp_root, openAppIntent(context, "rank", 72))
            rv.setOnClickPendingIntent(R.id.w_grp_banner, openAppIntent(context, "rank", 73))
            rv.setOnClickPendingIntent(R.id.w_grp_heroes, openAppIntent(context, "rank", 74))
            return rv
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_NEXT_GROUP) {
            val st = CloudSync.getCachedState(context)
            CloudSync.cycleWidgetGroupIndex(context, st)
            val code = CloudSync.getSelectedWidgetGroupCode(context, st)
            updateViews(context, st, CloudSync.getCachedGroupState(context, code))
            val pending = goAsync()
            widgetExecutor.execute {
                try {
                    val fresh = CloudSync.fetchGroupState(context, code)
                    updateViews(context, st, fresh)
                } finally { pending.finish() }
            }
        }
    }

    override fun onAppWidgetOptionsChanged(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int, newOptions: Bundle) {
        val st = CloudSync.getCachedState(context)
        val code = CloudSync.getSelectedWidgetGroupCode(context, st)
        val rv = buildRemoteViews(context, st, CloudSync.getCachedGroupState(context, code), isCompactHeight(newOptions))
        appWidgetManager.updateAppWidget(appWidgetId, rv)
    }

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        val cached = CloudSync.getCachedState(context)
        val code = CloudSync.getSelectedWidgetGroupCode(context, cached)
        updateViews(context, cached, CloudSync.getCachedGroupState(context, code))
        val pending = goAsync()
        widgetExecutor.execute {
            try {
                val st = CloudSync.fetchState(context)
                val nextCode = CloudSync.getSelectedWidgetGroupCode(context, st)
                val grp = CloudSync.fetchGroupState(context, nextCode)
                updateViews(context, st, grp)
            } finally { pending.finish() }
        }
    }

    private fun updateViews(context: Context, state: JSONObject?, group: JSONObject?) {
        val mgr = AppWidgetManager.getInstance(context)
        val ids = mgr.getAppWidgetIds(ComponentName(context, GroupRoyalWidgetProvider::class.java))
        if (ids.isEmpty()) return
        for (id in ids) {
            mgr.updateAppWidget(id, buildRemoteViews(context, state, group, isCompactWidget(mgr, id)))
        }
    }
}