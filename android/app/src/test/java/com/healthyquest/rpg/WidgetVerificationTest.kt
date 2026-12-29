package com.healthyquest.rpg

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.drawable.BitmapDrawable
import android.view.View
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.RemoteViews
import android.widget.ViewFlipper
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.io.FileOutputStream

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "xhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class WidgetVerificationTest {

    private fun sampleState(): JSONObject = JSONObject().apply {
        put("name", "Herói")
        put("level", 1)
        put("xp", 0)
        put("gold", 30)
        put("energy", 0)
        put("streakWeeks", 0)
        put("waterTodayMl", 0)
        put("waterGoalMl", 2000)
        put("waterGoalDays", JSONArray())
        put("custom", JSONObject().apply {
            put("gender", "masc")
            put("skin", "clara")
            put("hair", "castanho")
            put("outfit", "azul")
            put("terrain", "academia")
            put("frame", "padrao")
        })
        put("dailyQuests", JSONObject().apply {
            put("workout", false)
            put("water", false)
            put("recipe", false)
            put("battle", true) // Igual à Image 4 de referência!
        })
        put("persona", JSONObject().apply {
            put("active", true)
            put("startWeight", 92.0)
            put("currentWeight", 90.5)
            put("goalLossKg", 8.0)
            put("startDate", "2026-12-27")
            put("deadlineDate", "2027-03-04")
            put("destinyPoints", 1)
        })
    }

    private fun inflateAndMeasure(ctx: Context, rv: RemoteViews, wPx: Int, hPx: Int): View {
        val host = FrameLayout(ctx)
        val view = rv.apply(ctx, host)
        host.addView(view, FrameLayout.LayoutParams(wPx, hPx))
        host.measure(
            View.MeasureSpec.makeMeasureSpec(wPx, View.MeasureSpec.EXACTLY),
            View.MeasureSpec.makeMeasureSpec(hPx, View.MeasureSpec.EXACTLY)
        )
        host.layout(0, 0, wPx, hPx)
        return view
    }

    private fun renderViewToPng(view: View, outFile: File) {
        outFile.parentFile?.mkdirs()
        val bmp = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        c.drawColor(Color.parseColor("#12101C"))
        view.draw(c)
        FileOutputStream(outFile).use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    @Test
    fun verifyEveryWorkoutZoneClickReallyChangesState() {
        val ctx = RuntimeEnvironment.getApplication()
        val st = sampleState()
        CloudSync.saveLocalStateFromWebView(ctx, st.toString())
        CloudSync.clearDraftCombo(ctx)

        val provider = WorkoutWidgetProvider()
        fun clickAndDeliver(viewId: Int, alreadyApplied: () -> Boolean = { false }) {
            org.robolectric.shadows.ShadowApplication.getInstance().clearBroadcastIntents()
            val v = inflateAndMeasure(ctx, WorkoutWidgetProvider.buildRemoteViews(ctx, st), 780, 780)
            val target = v.findViewById<View>(viewId)
            assertTrue("Zona $viewId precisa ser clicável", target.hasOnClickListeners())
            target.performClick()
            org.robolectric.Shadows.shadowOf(android.os.Looper.getMainLooper()).idle()
            val sent = org.robolectric.Shadows.shadowOf(ctx as android.app.Application).broadcastIntents
            if (!alreadyApplied()) {
                sent.lastOrNull()?.let { provider.onReceive(ctx, it) }
            }
        }

        val zones = listOf(
            R.id.w_wrk_s15 to 15, R.id.w_wrk_s30 to 30, R.id.w_wrk_s45 to 45, R.id.w_wrk_s60 to 60,
            R.id.w_wrk_s75 to 75, R.id.w_wrk_s90 to 90, R.id.w_wrk_s105 to 105, R.id.w_wrk_s120 to 120
        )
        for ((id, mins) in zones) {
            clickAndDeliver(id) { CloudSync.getDraftMinutes(ctx) == mins }
            assertEquals("Toque na zona do slider deve ir para $mins min", mins, CloudSync.getDraftMinutes(ctx))
        }

        val before = CloudSync.getDraftTypeIdx(ctx)
        clickAndDeliver(R.id.w_wrk_type_next) { CloudSync.getDraftTypeIdx(ctx) != before }
        assertEquals((before + 1) % CloudSync.WORKOUT_OPTIONS.size, CloudSync.getDraftTypeIdx(ctx))

        clickAndDeliver(R.id.w_wrk_add_combo) { CloudSync.getDraftCombo(ctx).size == 1 }
        assertEquals(1, CloudSync.getDraftCombo(ctx).size)
        clickAndDeliver(R.id.w_wrk_combo_text) { CloudSync.getDraftCombo(ctx).isEmpty() }
        assertEquals(0, CloudSync.getDraftCombo(ctx).size)
    }

    @Test
    fun verifyNotificationsRunAndShowTest() {
        val ctx = RuntimeEnvironment.getApplication()
        Reminders.ensureChannel(ctx)
        Reminders.showTest(ctx)
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
        val posted = org.robolectric.Shadows.shadowOf(nm).allNotifications
        assertTrue("Notificação de teste deve ser publicada", posted.isNotEmpty())
        assertEquals("1.34.0", AppUpdater.versionName(ctx))
        assertEquals(18L, AppUpdater.parseRemoteBuildCode("Notas...\nVERSION=1.34.0\nBUILD_CODE=18"))
        assertEquals("1.34.0", AppUpdater.parseRemoteVersionName("VERSION=1.34.0\nBUILD_CODE=18"))
        assertEquals(0L, AppUpdater.parseRemoteBuildCode("sem versao"))
    }

    @Test
    fun verifyFormulasAndSpritesParity() {
        val ctx = RuntimeEnvironment.getApplication()
        assertNotNull(WidgetArt.pixelFont(ctx))
        assertNotNull(WidgetArt.retroFont(ctx))

        // 1:1 com Image 3: 30 min Musculação sem bônus manhã = +54 XP • +21 ouro • +1 energia
        val single = CloudSync.calcSingleWorkoutReward(0, 30, 0, morningBonus = false)
        assertEquals(54, single.xp)
        assertEquals(21, single.gold)
        assertEquals(1, single.energy)

        // Combo 2x (+5%)
        val combo = CloudSync.calcSessionPreview(listOf(ComboEntry(0, 30), ComboEntry(3, 15)), 0, morningBonus = false)
        assertEquals(2, combo.count)
        assertEquals(5, combo.comboPct)

        assertEquals(120, CloudSync.xpNeededForLevel(1))
        assertEquals(809, CloudSync.xpNeededForLevel(10))

        // Paridade 1:1 de computeHeroMood com getHeroMoodState() de src/data.js:
        // 1) Sem treinos e 80% de água -> Enferrujado (NÃO Energizado!)
        val stNoWorkoutsHighWater = sampleState().apply {
            put("waterTodayMl", 1600)
            put("waterGoalMl", 2000)
            put("workouts", JSONArray())
        }
        assertEquals("sluggish", WidgetArt.computeHeroMood(stNoWorkoutsHighWater).id)

        // 2) Água < 25% -> Com sede (dehydrated)
        val stThirsty = sampleState().apply {
            put("waterTodayMl", 200)
            put("waterGoalMl", 2000)
        }
        assertEquals("dehydrated", WidgetArt.computeHeroMood(stThirsty).id)

        // 3) Treinou hoje + 100% água -> Imparável (supercharged)
        val stSuper = sampleState().apply {
            put("waterTodayMl", 2000)
            put("waterGoalMl", 2000)
            put("workouts", JSONArray().put(JSONObject().put("date", CloudSync.todayKey())))
        }
        assertEquals("supercharged", WidgetArt.computeHeroMood(stSuper).id)

        // Verifica todos os 9 terrenos + 10 molduras + gêneros
        val terrains = listOf("academia", "floresta", "lago", "cozinha_br", "vulcao", "arena_ferro", "palacio", "galaxia", "templo_66")
        val frames = listOf("padrao", "bronze_gota", "esmeralda_folha", "rubi_chama", "ferro_forjado", "chef_br", "safira_onda", "ouro_royal", "cosmica_neon", "suprema_66")
        for (i in terrains.indices) {
            val st = sampleState().apply {
                put("level", 1 + i * 6)
                put("custom", JSONObject().apply {
                    put("gender", if (i % 2 == 0) "masc" else "fem")
                    put("skin", "clara")
                    put("hair", "castanho")
                    put("outfit", "azul")
                    put("terrain", terrains[i])
                    put("frame", frames[i])
                })
            }
            val bmp = WidgetArt.drawHeroStageBitmap(st, 0f)
            assertEquals(192, bmp.width)
            assertEquals(192, bmp.height)
        }
    }

    @Test
    fun verifyLayoutsAnimationsInteractivityAndRenderPreviews() {
        val ctx = RuntimeEnvironment.getApplication()
        val st = sampleState()
        CloudSync.saveLocalStateFromWebView(ctx, st.toString())
        CloudSync.clearDraftCombo(ctx)
        CloudSync.setDraftMinutes(ctx, 30)

        val sizes = listOf(
            780 to 780,  // 390x390dp (4x4 padrão)
            824 to 860,  // Realme GT 7T 4x4 alto
            720 to 580,  // Redimensionado compacto 4x3
            980 to 1320  // Grade 5x7 estendida!
        )

        val outDir = File("build/widget-previews")

        for ((idx, sz) in sizes.withIndex()) {
            val (w, h) = sz

            // 1. MISSÕES
            val rvMis = MissionsWidgetProvider.buildRemoteViews(ctx, st)
            val vMis = inflateAndMeasure(ctx, rvMis, w, h)
            val heroFlip = vMis.findViewById<ViewFlipper>(R.id.w_mis_hero_flipper)
            assertTrue(heroFlip.isAutoStart)
            assertEquals(4, heroFlip.childCount)
            val f0 = (vMis.findViewById<ImageView>(R.id.w_mis_hero_f0).drawable as BitmapDrawable).bitmap
            val f1 = (vMis.findViewById<ImageView>(R.id.w_mis_hero_f1).drawable as BitmapDrawable).bitmap
            val f3 = (vMis.findViewById<ImageView>(R.id.w_mis_hero_f3).drawable as BitmapDrawable).bitmap
            assertFalse("Frames do herói devem se mover (idle bob)", f0.sameAs(f1))
            assertFalse("Frame 3 deve piscar olhos/animar", f0.sameAs(f3))

            for (id in listOf(R.id.w_mis_title, R.id.w_mis_hero_flipper, R.id.w_mis_info, R.id.w_mis_q1, R.id.w_mis_q2, R.id.w_mis_q3, R.id.w_mis_q4, R.id.wnav_hero, R.id.wnav_config)) {
                val child = vMis.findViewById<View>(id)
                assertTrue("View $id no widget Missões (${w}x$h) colapsou: h=${child.height}", child.width >= 36 && child.height >= 24)
            }
            if (idx == 0) renderViewToPng(vMis, File(outDir, "preview_missions.png"))
            if (idx == 2) renderViewToPng(vMis, File(outDir, "preview_missions_compact_4x3.png"))

            // 2. TREINO HÍBRIDO (limpo, sem herói no widget de treino)
            val rvWrk = WorkoutWidgetProvider.buildRemoteViews(ctx, st)
            val vWrk = inflateAndMeasure(ctx, rvWrk, w, h)
            for (id in listOf(R.id.w_wrk_title, R.id.w_wrk_type_lbl, R.id.w_wrk_type_box, R.id.w_wrk_dur_hdr, R.id.w_wrk_slider_img, R.id.w_wrk_add_combo, R.id.w_wrk_combo_text, R.id.w_wrk_preview, R.id.w_wrk_submit, R.id.w_wrk_msg, R.id.wnav_workouts)) {
                val child = vWrk.findViewById<View>(id)
                assertTrue("View $id no widget Treino (${w}x$h) colapsou: h=${child.height}", child.width >= 36 && child.height >= 20)
            }
            if (idx == 0) renderViewToPng(vWrk, File(outDir, "preview_workout.png"))
            if (idx == 3) renderViewToPng(vWrk, File(outDir, "preview_workout_5x7.png"))

            // 3. ÁGUA
            val rvWat = WaterWidgetProvider.buildRemoteViews(ctx, st)
            val vWat = inflateAndMeasure(ctx, rvWat, w, h)
            val watFlip = vWat.findViewById<ViewFlipper>(R.id.w_water_flipper)
            assertTrue(watFlip.isAutoStart)
            val wf0 = (vWat.findViewById<ImageView>(R.id.w_water_glass_f0).drawable as BitmapDrawable).bitmap
            val wf1 = (vWat.findViewById<ImageView>(R.id.w_water_glass_f1).drawable as BitmapDrawable).bitmap
            assertFalse("Onda da água deve se mover entre frames", wf0.sameAs(wf1))
            for (id in listOf(R.id.w_water_title, R.id.w_water_streak, R.id.w_water_flipper, R.id.w_btn_200, R.id.w_btn_400, R.id.w_btn_500, R.id.w_water_msg, R.id.wnav_health)) {
                val child = vWat.findViewById<View>(id)
                assertTrue("View $id no widget Água (${w}x$h) colapsou: h=${child.height}", child.width >= 36 && child.height >= 20)
            }
            if (idx == 0) renderViewToPng(vWat, File(outDir, "preview_water.png"))

            // 4. ROYAL
            val rvRoy = RoyalWidgetProvider.buildRemoteViews(ctx, st)
            val vRoy = inflateAndMeasure(ctx, rvRoy, w, h)
            for (id in listOf(R.id.w_royal_title, R.id.w_royal_banner, R.id.w_royal_start, R.id.w_royal_cur, R.id.w_royal_goal, R.id.w_royal_prog, R.id.w_royal_meta, R.id.wnav_royal)) {
                val child = vRoy.findViewById<View>(id)
                assertTrue("View $id no widget Royal (${w}x$h) colapsou: h=${child.height}", child.width >= 36 && child.height >= 20)
            }
            if (idx == 0) renderViewToPng(vRoy, File(outDir, "preview_royal.png"))
        }

        // Testa interatividade real: pulo do herói, slider de duração, combo e água!
        MissionsWidgetProvider().onReceive(ctx, Intent(MissionsWidgetProvider.ACTION_HERO_HOP))
        assertTrue(CloudSync.isHeroJumping(ctx))

        val wrkProvider = WorkoutWidgetProvider()
        wrkProvider.onReceive(ctx, Intent(WorkoutWidgetProvider.ACTION_SET_MIN).putExtra("mins", 45))
        assertEquals(45, CloudSync.getDraftMinutes(ctx))
        wrkProvider.onReceive(ctx, Intent(WorkoutWidgetProvider.ACTION_ADD_COMBO))
        wrkProvider.onReceive(ctx, Intent(WorkoutWidgetProvider.ACTION_TYPE_NEXT))
        wrkProvider.onReceive(ctx, Intent(WorkoutWidgetProvider.ACTION_SET_MIN).putExtra("mins", 15))
        wrkProvider.onReceive(ctx, Intent(WorkoutWidgetProvider.ACTION_ADD_COMBO))
        assertEquals(2, CloudSync.getDraftCombo(ctx).size)

        // Renderiza preview de Treino com Combo montado + Água em 60% (1200ml)!
        val vWrkCombo = inflateAndMeasure(ctx, WorkoutWidgetProvider.buildRemoteViews(ctx, st), 780, 780)
        renderViewToPng(vWrkCombo, File(outDir, "preview_workout_combo.png"))

        val stWater = sampleState().apply { put("waterTodayMl", 1200) }
        val vWatFilled = inflateAndMeasure(ctx, WaterWidgetProvider.buildRemoteViews(ctx, stWater), 780, 780)
        renderViewToPng(vWatFilled, File(outDir, "preview_water_filled.png"))

        // Verifica os 4 layouts compactos 4x2 (780x360)
        val cMis = inflateAndMeasure(ctx, MissionsWidgetProvider.buildRemoteViews(ctx, st, compact = true), 780, 360)
        assertEquals(4, cMis.findViewById<ViewFlipper>(R.id.w_mis_hero_flipper).childCount)
        renderViewToPng(cMis, File(outDir, "preview_missions_4x2.png"))

        val cWrk = inflateAndMeasure(ctx, WorkoutWidgetProvider.buildRemoteViews(ctx, st, compact = true), 780, 360)
        assertTrue(cWrk.findViewById<View>(R.id.w_wrk_submit).height >= 24)
        renderViewToPng(cWrk, File(outDir, "preview_workout_4x2.png"))

        val cWat = inflateAndMeasure(ctx, WaterWidgetProvider.buildRemoteViews(ctx, stWater, compact = true), 780, 360)
        assertTrue(cWat.findViewById<View>(R.id.w_btn_400).height >= 24)
        renderViewToPng(cWat, File(outDir, "preview_water_4x2.png"))

        val cRoy = inflateAndMeasure(ctx, RoyalWidgetProvider.buildRemoteViews(ctx, st, compact = true), 780, 360)
        assertTrue(cRoy.findViewById<View>(R.id.w_royal_banner).height >= 40)
        renderViewToPng(cRoy, File(outDir, "preview_royal_4x2.png"))

        // Verifica o 5º widget (Guilda Royal - Grupo Co-op com sprites reais dos amigos) em 4x4 e 4x2!
        val sampleGroup = JSONObject().apply {
            put("code", "RYL-TEST")
            put("name", "Guilda Shape")
            put("daysLeft", 42)
            put("barrierPct", 55)
            put("avgProgressPct", 45)
            put("boss", JSONObject().apply { put("hp", 3600); put("maxHp", 3600) })
            put("members", JSONArray().apply {
                put(JSONObject().apply { put("id", "u1"); put("name", "Gabriel"); put("level", 12); put("progressPct", 60); put("moodId", "pumped") })
                put(JSONObject().apply { put("id", "u2"); put("name", "Lucas"); put("level", 8); put("progressPct", 30); put("moodId", "normal") })
            })
        }
        val vGrp = inflateAndMeasure(ctx, GroupRoyalWidgetProvider.buildRemoteViews(ctx, st, sampleGroup, compact = false), 780, 780)
        assertTrue(vGrp.findViewById<View>(R.id.w_grp_heroes).height >= 60)
        renderViewToPng(vGrp, File(outDir, "preview_royal_group.png"))

        val cGrp = inflateAndMeasure(ctx, GroupRoyalWidgetProvider.buildRemoteViews(ctx, st, sampleGroup, compact = true), 780, 360)
        assertTrue(cGrp.findViewById<View>(R.id.w_grp_heroes).height >= 40)
        renderViewToPng(cGrp, File(outDir, "preview_royal_group_4x2.png"))
    }
}
