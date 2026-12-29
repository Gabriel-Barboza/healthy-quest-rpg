package com.healthyquest.rpg

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import org.json.JSONObject
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

object WidgetArt {

    private var cachedPixel: Typeface? = null
    private var cachedRetro: Typeface? = null

    fun pixelFont(context: Context): Typeface {
        cachedPixel?.let { return it }
        return try {
            Typeface.createFromAsset(context.assets, "fonts/PressStart2P-Regular.ttf").also { cachedPixel = it }
        } catch (_: Exception) {
            Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
        }
    }

    fun retroFont(context: Context): Typeface {
        cachedRetro?.let { return it }
        return try {
            Typeface.createFromAsset(context.assets, "fonts/VT323-Regular.ttf").also { cachedRetro = it }
        } catch (_: Exception) {
            Typeface.create(Typeface.MONOSPACE, Typeface.NORMAL)
        }
    }

    private fun col(hex: String): Int = Color.parseColor(hex)

    private fun drawShadowText(
        c: Canvas,
        text: String,
        x: Float,
        y: Float,
        paint: Paint,
        dx: Float = 2.5f,
        dy: Float = 2.5f,
        shadowCol: Int = Color.BLACK
    ) {
        val orig = paint.color
        paint.color = shadowCol
        c.drawText(text, x + dx, y + dy, paint)
        paint.color = orig
        c.drawText(text, x, y, paint)
    }

    private fun drawPixelPlus(c: Canvas, cx: Float, cy: Float, arm: Float = 9f, thick: Float = 3.5f) {
        val p = Paint().apply { isAntiAlias = false; style = Paint.Style.FILL }
        p.color = Color.BLACK
        c.drawRect(cx - arm - 1.5f, cy - thick - 1.5f, cx + arm + 1.5f, cy + thick + 1.5f, p)
        c.drawRect(cx - thick - 1.5f, cy - arm - 1.5f, cx + thick + 1.5f, cy + arm + 1.5f, p)
        p.color = col("#818CF8")
        c.drawRect(cx - arm, cy - thick, cx + arm, cy + thick, p)
        c.drawRect(cx - thick, cy - arm, cx + thick, cy + arm, p)
    }

    private fun drawPixelIcon32(c: Canvas, rawKey: String, ox: Float, oy: Float, sizePx: Float) {
        val s = sizePx / 16f
        val p = Paint().apply { isAntiAlias = false; style = Paint.Style.FILL }
        val O = "#120C1C"
        fun r(x: Int, y: Int, w: Int, h: Int, hex: String) {
            p.color = col(hex)
            c.drawRect(ox + floor(x * s), oy + floor(y * s), ox + ceil((x + w) * s), oy + ceil((y + h) * s), p)
        }
        fun orb(rimD: String, rimM: String, inD: String, inM: String, inH: String) {
            r(5, 1, 6, 14, O); r(3, 2, 10, 12, O); r(2, 3, 12, 10, O); r(1, 5, 14, 6, O)
            r(5, 2, 6, 12, rimD); r(3, 3, 10, 10, rimD); r(2, 5, 12, 6, rimD)
            r(5, 3, 6, 10, rimM); r(3, 5, 10, 6, rimM); r(4, 4, 8, 8, inD)
            r(5, 4, 6, 8, inM); r(4, 5, 8, 6, inM)
            r(5, 4, 4, 2, inH); r(4, 5, 2, 2, "#FFFFFF")
        }
        when (rawKey) {
            "hero" -> {
                r(3, 1, 10, 10, O); r(4, 11, 8, 2, O); r(6, 13, 4, 2, O)
                r(4, 2, 8, 9, "#B45309"); r(5, 11, 6, 2, "#B45309"); r(7, 13, 2, 1, "#B45309")
                r(4, 2, 8, 8, "#FACC15"); r(5, 3, 6, 7, "#0284C7"); r(5, 3, 3, 7, "#38BDF8")
                r(7, 4, 2, 6, "#FEF08A"); r(6, 6, 4, 2, "#FEF08A"); r(5, 3, 1, 2, "#E0F2FE")
            }
            "royal" -> {
                r(1, 5, 14, 8, O); r(4, 3, 3, 4, O); r(9, 3, 3, 4, O)
                r(2, 6, 12, 6, "#CA8A04"); r(5, 4, 1, 4, "#FACC15"); r(10, 4, 1, 4, "#FACC15")
                r(2, 6, 12, 4, "#FACC15"); r(2, 10, 12, 2, "#A16207"); r(2, 11, 12, 1, "#FEF08A")
                r(7, 10, 2, 2, "#DC2626"); r(4, 10, 2, 1, "#38BDF8"); r(10, 10, 2, 1, "#38BDF8")
            }
            "workouts" -> {
                r(1, 5, 3, 6, O); r(3, 4, 3, 8, O); r(10, 4, 3, 8, O); r(12, 5, 3, 6, O); r(5, 6, 6, 4, O)
                r(2, 6, 2, 4, "#475569"); r(4, 5, 1, 6, "#CBD5E1"); r(11, 5, 1, 6, "#CBD5E1"); r(12, 6, 2, 4, "#475569")
                r(5, 7, 6, 2, "#94A3B8"); r(5, 7, 6, 1, "#F1F5F9"); r(4, 5, 1, 2, "#FFFFFF"); r(11, 5, 1, 2, "#FFFFFF")
            }
            "battle" -> {
                r(1, 3, 14, 10, O)
                r(2, 4, 4, 8, "#D97706"); r(6, 4, 4, 8, "#F59E0B"); r(10, 4, 4, 8, "#FDE68A")
                r(3, 5, 2, 3, "#22C55E"); r(8, 6, 3, 3, "#38BDF8"); r(6, 8, 2, 2, "#DC2626"); r(11, 5, 2, 2, "#4ADE80")
            }
            "health" -> {
                r(6, 1, 4, 3, O); r(5, 4, 6, 3, O); r(3, 7, 10, 6, O); r(5, 13, 6, 2, O)
                r(7, 2, 2, 3, "#0284C7"); r(6, 5, 4, 3, "#38BDF8"); r(4, 7, 8, 5, "#38BDF8"); r(6, 12, 4, 2, "#0284C7")
                r(5, 7, 2, 3, "#BAE6FD"); r(6, 6, 1, 2, "#FFFFFF")
            }
            "config" -> {
                r(6, 1, 4, 14, O); r(1, 6, 14, 4, O); r(3, 3, 10, 10, O)
                r(7, 2, 2, 12, "#64748B"); r(2, 7, 12, 2, "#64748B"); r(4, 4, 8, 8, "#CBD5E1")
                r(7, 2, 2, 2, "#F8FAFC"); r(6, 6, 4, 4, O); r(7, 7, 2, 2, "#1E293B")
            }
            "scroll" -> {
                r(2, 2, 12, 12, O)
                r(3, 3, 10, 2, "#D97706"); r(3, 3, 10, 1, "#FEF08A")
                r(4, 5, 8, 6, "#FEF3C7"); r(5, 6, 6, 1, "#92400E"); r(5, 8, 5, 1, "#92400E")
                r(3, 11, 10, 2, "#D97706"); r(3, 12, 10, 1, "#92400E")
            }
            "sword" -> {
                r(10, 1, 5, 5, O); r(8, 3, 5, 5, O); r(6, 5, 5, 5, O); r(4, 7, 5, 5, O); r(2, 10, 5, 5, O)
                r(11, 2, 3, 3, "#CBD5E1"); r(9, 4, 3, 3, "#E2E8F0"); r(7, 6, 3, 3, "#CBD5E1"); r(6, 7, 2, 2, "#94A3B8")
                r(11, 2, 2, 1, "#FFFFFF"); r(9, 4, 1, 1, "#FFFFFF")
                r(4, 8, 4, 2, "#FACC15"); r(3, 11, 2, 2, "#92400E"); r(2, 13, 2, 1, "#FACC15")
            }
            "energy" -> {
                r(7, 1, 6, 5, O); r(5, 5, 8, 5, O); r(6, 9, 5, 6, O)
                r(8, 2, 4, 4, "#EA580C"); r(7, 6, 5, 3, "#FACC15"); r(7, 9, 3, 4, "#FACC15")
                r(8, 3, 2, 3, "#FEF9C3"); r(8, 6, 2, 2, "#FFFFFF")
            }
            "streak" -> {
                r(6, 1, 4, 4, O); r(4, 4, 8, 5, O); r(3, 7, 10, 6, O); r(5, 13, 6, 2, O)
                r(7, 2, 2, 4, "#DC2626"); r(5, 5, 6, 5, "#F97316"); r(4, 8, 8, 4, "#F97316"); r(6, 12, 4, 2, "#EA580C")
                r(6, 8, 4, 4, "#FACC15"); r(7, 9, 2, 3, "#FEF9C3")
            }
            "gold" -> {
                r(4, 2, 8, 12, O); r(2, 4, 12, 8, O)
                r(5, 3, 6, 10, "#B45309"); r(3, 5, 10, 6, "#FACC15"); r(5, 4, 6, 8, "#EAB308")
                r(7, 5, 2, 6, "#FEF08A"); r(5, 4, 2, 2, "#FFFFFF")
            }
            "check" -> {
                r(1, 7, 5, 5, O); r(4, 9, 5, 5, O); r(7, 6, 5, 5, O); r(10, 3, 5, 5, O)
                r(2, 8, 3, 3, "#22C55E"); r(5, 10, 3, 3, "#16A34A"); r(8, 7, 3, 3, "#4ADE80"); r(11, 4, 3, 3, "#86EFAC")
                r(12, 4, 1, 1, "#FFFFFF")
            }
            "cross" -> {
                r(2, 2, 4, 4, O); r(10, 2, 4, 4, O); r(5, 5, 6, 6, O); r(2, 10, 4, 4, O); r(10, 10, 4, 4, O)
                r(3, 3, 2, 2, "#EF4444"); r(11, 3, 2, 2, "#EF4444"); r(6, 6, 4, 4, "#DC2626")
                r(3, 11, 2, 2, "#B91C1C"); r(11, 11, 2, 2, "#B91C1C"); r(3, 3, 1, 1, "#FCA5A5")
            }
            "plus" -> {
                r(6, 2, 4, 12, O); r(2, 6, 12, 4, O)
                r(7, 3, 2, 10, "#22C55E"); r(3, 7, 10, 2, "#22C55E"); r(7, 3, 2, 3, "#86EFAC"); r(3, 7, 3, 1, "#BBF7D0")
            }
            "clock" -> {
                r(4, 1, 8, 14, O); r(2, 3, 12, 10, O)
                r(5, 2, 6, 12, "#B45309"); r(3, 4, 10, 8, "#FACC15"); r(4, 4, 8, 8, "#F8FAFC")
                r(7, 5, 2, 4, "#1E293B"); r(7, 8, 4, 1, "#DC2626"); r(5, 4, 2, 1, "#FFFFFF")
            }
            "scale" -> {
                r(7, 2, 2, 11, O); r(2, 4, 12, 3, O); r(4, 12, 8, 3, O)
                r(7, 3, 2, 10, "#FACC15"); r(3, 5, 10, 1, "#FEF08A"); r(5, 13, 6, 1, "#B45309")
                r(2, 7, 4, 3, "#38BDF8"); r(10, 7, 4, 3, "#38BDF8")
            }
            "run" -> {
                r(2, 8, 12, 6, O); r(4, 5, 7, 5, O)
                r(3, 9, 10, 4, "#EF4444"); r(5, 6, 5, 3, "#F87171"); r(3, 12, 10, 1, "#F8FAFC"); r(7, 8, 3, 2, "#FACC15")
            }
            "home" -> {
                r(7, 1, 2, 3, O); r(4, 3, 8, 4, O); r(2, 6, 12, 8, O)
                r(5, 4, 6, 3, "#DC2626"); r(3, 7, 10, 6, "#FEF3C7"); r(6, 9, 4, 4, "#92400E"); r(9, 7, 2, 2, "#38BDF8")
            }
            "walk" -> {
                r(3, 2, 5, 8, O); r(8, 6, 5, 8, O)
                r(4, 3, 3, 6, "#4ADE80"); r(9, 7, 3, 6, "#22C55E"); r(4, 3, 1, 2, "#BBF7D0")
            }
            "stretch" -> {
                r(6, 2, 4, 4, O); r(3, 6, 10, 4, O); r(5, 9, 6, 5, O)
                r(7, 3, 2, 2, "#FBD3B6"); r(4, 7, 8, 2, "#A855F7"); r(6, 10, 4, 3, "#7C3AED")
            }
            "moodSuper" -> {
                orb("#CA8A04", "#FACC15", "#EA580C", "#FACC15", "#FEF08A")
                r(7, 4, 3, 3, "#FFFFFF"); r(6, 7, 4, 2, "#FEF9C3"); r(7, 9, 2, 3, "#FFFFFF")
            }
            "moodPumped" -> {
                orb("#B91C1C", "#EF4444", "#991B1B", "#F97316", "#FDBA74")
                r(7, 5, 2, 5, "#FEF08A"); r(6, 7, 4, 3, "#FACC15")
            }
            "moodNormal" -> {
                orb("#0369A1", "#38BDF8", "#1E3A8A", "#0284C7", "#7DD3FC")
                r(6, 5, 4, 6, "#FEF08A"); r(7, 6, 2, 4, "#FFFFFF")
            }
            "moodDehydrated" -> {
                orb("#0284C7", "#38BDF8", "#1E293B", "#475569", "#94A3B8")
                r(7, 5, 2, 5, "#38BDF8"); r(6, 8, 4, 3, "#7DD3FC"); r(7, 6, 1, 2, "#FFFFFF")
            }
            "moodSluggish" -> {
                orb("#4C1D95", "#8B5CF6", "#1E1B4B", "#312E81", "#6366F1")
                r(5, 5, 6, 1, "#E2E8F0"); r(8, 6, 2, 2, "#CBD5E1"); r(6, 8, 2, 2, "#CBD5E1"); r(5, 10, 6, 1, "#E2E8F0")
            }
            else -> {
                r(4, 4, 8, 8, O); r(5, 5, 6, 6, "#FACC15")
            }
        }
    }

    private fun drawIconAndTextCentered(
        c: Canvas,
        iconKey: String,
        text: String,
        cx: Float,
        cy: Float,
        iconSizePx: Float,
        textSizePx: Float,
        textFont: Typeface,
        textColor: Int,
        gap: Float = 10f
    ) {
        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = textFont
            textSize = textSizePx
            color = textColor
            textAlign = Paint.Align.LEFT
        }
        val hasIcon = iconKey.isNotEmpty()
        val ew = if (hasIcon) iconSizePx else 0f
        val tw = if (text.isNotEmpty()) tp.measureText(text) else 0f
        val totalW = ew + (if (hasIcon && text.isNotEmpty()) gap else 0f) + tw
        var x = cx - totalW / 2f
        val tBase = cy - (tp.descent() + tp.ascent()) / 2f
        if (hasIcon) {
            val k = if (iconKey == "+") "plus" else iconKey
            drawPixelIcon32(c, k, x, cy - iconSizePx / 2f, iconSizePx)
            x += ew + gap
        }
        if (text.isNotEmpty()) {
            drawShadowText(c, text, x, tBase, tp, 2.5f, 2.5f)
        }
    }

    // ===== CABEÇALHOS & BOTÕES GERAIS =====

    fun headerBitmap(
        context: Context,
        iconKey: String,
        title: String,
        titleColorHex: String = "#FACC15",
        w: Int = 580,
        h: Int = 56
    ): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context)
            textSize = 21f
            color = col(titleColorHex)
            textAlign = Paint.Align.LEFT
        }
        val cy = h / 2f
        val iconSz = 36f
        var x = 2f
        if (iconKey.isNotEmpty()) {
            drawPixelIcon32(c, iconKey, x, cy - iconSz / 2f, iconSz)
            x += iconSz + 10f
        }
        drawShadowText(c, title, x, cy - (tp.descent() + tp.ascent()) / 2f, tp, 3f, 3f)
        return bmp
    }

    fun openChipBitmap(context: Context, label: String, w: Int = 196, h: Int = 52): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false }
        p.color = col("#171326")
        p.style = Paint.Style.FILL
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.color = col("#3C3463")
        p.style = Paint.Style.STROKE
        p.strokeWidth = 4f
        c.drawRect(2f, 2f, w - 2f, h - 2f, p)

        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context)
            textSize = 31f
            color = col("#FACC15")
            textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, label, w / 2f, h / 2f - (tp.descent() + tp.ascent()) / 2f, tp, 2f, 2f)
        return bmp
    }

    /**
     * Botão 1:1 com .pixel-btn de styles.css:
     * border: 3px solid #000; box-shadow: inset 0 -3px 0 rgba(0,0,0,0.35), inset 0 2px 0 rgba(255,255,255,0.25)
     */
    fun pixelButtonBitmap(
        context: Context,
        emoji: String,
        label: String,
        bgHex: String,
        w: Int = 250,
        h: Int = 78,
        fontSizePx: Float = 21f
    ): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false; style = Paint.Style.FILL }

        // Borda externa preta 3px (6px em 2x)
        p.color = Color.BLACK
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)

        // Corpo principal
        val b = 6f
        p.color = col(bgHex)
        c.drawRect(b, b, w - b, h - b, p)

        // Brilho interno superior: rgba(255,255,255,0.25)
        p.color = Color.argb(64, 255, 255, 255)
        c.drawRect(b, b, w - b, b + 4f, p)

        // Sombra interna inferior: rgba(0,0,0,0.35)
        p.color = Color.argb(90, 0, 0, 0)
        c.drawRect(b, h - b - 7f, w - b, h - b, p)

        drawIconAndTextCentered(
            c, emoji, label,
            cx = w / 2f,
            cy = h / 2f - 1f,
            iconSizePx = fontSizePx + 10f,
            textSizePx = fontSizePx,
            textFont = pixelFont(context),
            textColor = Color.WHITE,
            gap = 10f
        )
        return bmp
    }

    fun navTileBitmap(context: Context, iconKey: String, label: String, w: Int = 124, h: Int = 92): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false }
        p.color = col("#171326")
        p.style = Paint.Style.FILL
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.color = col("#3C3463")
        p.style = Paint.Style.STROKE
        p.strokeWidth = 4f
        c.drawRect(2f, 2f, w - 2f, h - 2f, p)

        drawPixelIcon32(c, iconKey, (w - 40f) / 2f, 9f, 40f)

        val lp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 27f; textAlign = Paint.Align.CENTER; color = col("#F4F1FF")
        }
        drawShadowText(c, label, w / 2f, 77f, lp, 2f, 2f)
        return bmp
    }

    fun helperCenteredBitmap(
        context: Context,
        text: String,
        colorHex: String = "#A69EC9",
        w: Int = 780,
        h: Int = 46,
        fontSizePx: Float = 31f
    ): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context)
            textSize = fontSizePx
            color = col(colorHex)
            textAlign = Paint.Align.CENTER
        }
        val base = h / 2f - (tp.descent() + tp.ascent()) / 2f
        drawShadowText(c, text, w / 2f, base, tp, 2f, 2f)
        return bmp
    }

    // ===== 1. WIDGET ÁGUA (1:1 com widget-water.html) =====

    fun streakBadgeBitmap(context: Context, streak: Int, w: Int = 580, h: Int = 62): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false }
        p.color = col("#0C2C47")
        p.style = Paint.Style.FILL
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.color = col("#38BDF8")
        p.style = Paint.Style.STROKE
        p.strokeWidth = 4f
        c.drawRect(2f, 2f, w - 2f, h - 2f, p)

        val plural = if (streak == 1) "dia seguido" else "dias seguidos"
        drawIconAndTextCentered(
            c, "streak", "Streak de Água: $streak $plural",
            cx = w / 2f, cy = h / 2f,
            iconSizePx = 32f, textSizePx = 33f,
            textFont = retroFont(context),
            textColor = col("#BAE6FD"),
            gap = 10f
        )
        return bmp
    }

    fun drawWaterGlass(context: Context, pctRaw: Int, ml: Int, wavePhase: Int = 0): Bitmap {
        val pct = pctRaw.coerceIn(0, 100)
        val w = 280
        val h = 320
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)

        val l = 28f
        val r = w - 28f
        val t = 10f
        val b = h - 16f
        val cornerR = 34f

        // Sombra inferior dura (0 6px 0 #090710)
        val shadowRadii = floatArrayOf(0f, 0f, 0f, 0f, cornerR, cornerR, cornerR, cornerR)
        val shadowPath = Path().apply {
            addRoundRect(RectF(l, t + 10f, r, b + 10f), shadowRadii, Path.Direction.CW)
        }
        c.drawPath(shadowPath, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = col("#090710"); style = Paint.Style.FILL })

        val outerPath = Path().apply {
            addRoundRect(RectF(l, t, r, b), shadowRadii, Path.Direction.CW)
        }
        val innerL = l + 8f
        val innerR = r - 8f
        val innerT = t + 5f
        val innerB = b - 8f
        val innerH = innerB - innerT
        val innerRadii = floatArrayOf(0f, 0f, 0f, 0f, cornerR - 6f, cornerR - 6f, cornerR - 6f, cornerR - 6f)
        val innerPath = Path().apply {
            addRoundRect(RectF(innerL, innerT, innerR, innerB), innerRadii, Path.Direction.CW)
        }

        // Interior escuro + borda interna #1e293b
        c.drawPath(innerPath, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = col("#0D1626"); style = Paint.Style.FILL })

        c.save()
        c.clipPath(innerPath)
        val effPct = max(4, pct)
        val fillH = innerH * (effPct / 100f)
        val waterTop = innerB - fillH

        val waterPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            if (pct == 0) {
                color = col("#64829C")
            } else {
                shader = LinearGradient(
                    0f, waterTop, 0f, innerB,
                    intArrayOf(col("#38BDF8"), col("#0284C7"), col("#0369A1")),
                    floatArrayOf(0f, 0.55f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
        }
        c.drawRect(innerL, waterTop, innerR, innerB, waterPaint)

        // Onda animada (muda entre frame 0 e frame 1 no ViewFlipper!)
        val waveShift = if (wavePhase % 2 == 0) -10f else 10f
        val waveH = if (wavePhase % 2 == 0) 9f else 13f
        val wavePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = if (pct == 0) col("#94ADC2") else Color.argb(195, 186, 230, 253)
            style = Paint.Style.FILL
        }
        c.drawOval(RectF(innerL - 22f + waveShift, waterTop - waveH, innerR + 22f + waveShift, waterTop + waveH), wavePaint)
        c.restore()

        // Borda prateada #cbd5e1 (4px laterais/base, 2px topo)
        c.drawPath(outerPath, Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = col("#CBD5E1"); style = Paint.Style.STROKE; strokeWidth = 7f
        })
        c.drawLine(l, t, r, t, Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = col("#94A3B8"); style = Paint.Style.STROKE; strokeWidth = 3f
        })

        val pctPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context); textSize = 38f; color = Color.WHITE; textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, "$pct%", w / 2f, h / 2f - 2f, pctPaint, 4f, 4f)

        val mlPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 36f; color = col("#E0F2FE"); textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, "$ml ml", w / 2f, h / 2f + 40f, mlPaint, 2.5f, 2.5f)
        return bmp
    }

    // ===== 2. WIDGET MODO ROYAL (1:1 com widget-royal.html) =====

    fun royalBannerBitmap(context: Context, mainText: String, subText: String, w: Int = 780, h: Int = 172): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint(Paint.ANTI_ALIAS_FLAG)

        // Card externo integrado 32-bit (#19121e com borda #7f1d1d)
        p.style = Paint.Style.FILL
        p.color = col("#19121E")
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)

        // Header escuro (#251526 -> #171220)
        val topH = (h * 0.63f)
        p.shader = LinearGradient(0f, 0f, w.toFloat(), topH, col("#251526"), col("#171220"), Shader.TileMode.CLAMP)
        c.drawRect(4f, 4f, w - 4f, topH, p)
        p.shader = null

        // Divisória escura entre header e faixa
        p.color = col("#07060B")
        c.drawRect(4f, topH - 2f, w - 4f, topH + 2f, p)

        // Faixa vermelha reta (#b91c1c -> #991b1b)
        p.shader = LinearGradient(0f, topH, 0f, h - 4f, col("#B91C1C"), col("#991B1B"), Shader.TileMode.CLAMP)
        c.drawRect(4f, topH + 2f, w - 4f, h - 4f, p)
        p.shader = null

        // Highlight sutil no topo da faixa
        p.color = Color.argb(55, 254, 202, 202)
        c.drawRect(4f, topH + 2f, w - 4f, topH + 5f, p)

        // Borda carmesim #7f1d1d
        p.style = Paint.Style.STROKE
        p.strokeWidth = 5f
        p.color = col("#7F1D1D")
        c.drawRect(2.5f, 2.5f, w - 2.5f, h - 2.5f, p)

        // Textos à esquerda (Dias até a / Batalha Final:)
        val isInactive = mainText.equals("INATIVO", ignoreCase = true)
        val kp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context); textSize = 15f; color = col("#FCA5A5"); textAlign = Paint.Align.LEFT
        }
        val ep = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context); textSize = 24f; color = col("#F87171"); textAlign = Paint.Align.LEFT
        }
        drawShadowText(c, if (isInactive) "Modo Royal" else "Dias até a", 26f, 40f, kp, 2f, 2f, col("#07060B"))
        drawShadowText(c, if (isInactive) "Sem Prazo:" else "Batalha Final:", 26f, 78f, ep, 3f, 3f, col("#07060B"))

        // Dígitos vermelhos inclinados estilo Persona 5 (d0 na frente de d1, igual .p5-digit!)
        val numToken = when {
            isInactive -> "META"
            mainText.contains("FINAL", ignoreCase = true) -> "HOJE"
            else -> Regex("\\d+").find(mainText)?.value ?: mainText.take(4)
        }
        val isWord = numToken.length > 3 || !numToken.all { it.isDigit() }
        val digitPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context)
            textSize = if (isWord) 22f else 38f
            color = col("#0B0910")
            textAlign = Paint.Align.CENTER
        }
        val boxPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
        val hiPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL; color = Color.argb(90, 254, 202, 202) }
        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE; strokeWidth = 4.5f; color = col("#07060B")
        }

        if (isWord) {
            val bw = 126f; val bh = 72f
            val bx = w - 28f - bw / 2f; val by = topH / 2f + 2f
            c.save(); c.translate(bx, by); c.rotate(-5f)
            boxPaint.shader = null; boxPaint.color = col("#07060B")
            c.drawRect(-bw / 2f + 4f, -bh / 2f + 5f, bw / 2f + 4f, bh / 2f + 5f, boxPaint)
            boxPaint.shader = LinearGradient(0f, -bh / 2f, 0f, bh / 2f, col("#EF4444"), col("#DC2626"), Shader.TileMode.CLAMP)
            c.drawRect(-bw / 2f, -bh / 2f, bw / 2f, bh / 2f, boxPaint)
            boxPaint.shader = null
            c.drawRect(-bw / 2f + 3f, -bh / 2f + 3f, bw / 2f - 3f, -bh / 2f + 6f, hiPaint)
            c.drawRect(-bw / 2f, -bh / 2f, bw / 2f, bh / 2f, borderPaint)
            c.drawText(numToken, 0f, -(digitPaint.descent() + digitPaint.ascent()) / 2f, digitPaint)
            c.restore()
        } else {
            val chars = numToken.toCharArray()
            val bw = 64f; val bh = 74f
            val step = bw - 8f // sobreposição igual margin-left: -4px
            val startX = w - 30f - ((chars.size - 1) * step + bw)
            // Ordem reversa para d0 (esquerda) ficar SEMPRE na frente (z-index: 2)!
            for (i in chars.indices.reversed()) {
                val cx = startX + i * step + bw / 2f
                val cy = topH / 2f + (if (i % 2 == 1) 5f else 0f)
                c.save(); c.translate(cx, cy); c.rotate(if (i % 2 == 0) -6f else 4f)
                boxPaint.shader = null; boxPaint.color = col("#07060B")
                c.drawRect(-bw / 2f + 4f, -bh / 2f + 6f, bw / 2f + 4f, bh / 2f + 6f, boxPaint)
                boxPaint.shader = LinearGradient(0f, -bh / 2f, 0f, bh / 2f, col("#EF4444"), col("#DC2626"), Shader.TileMode.CLAMP)
                c.drawRect(-bw / 2f, -bh / 2f, bw / 2f, bh / 2f, boxPaint)
                boxPaint.shader = null
                c.drawRect(-bw / 2f + 3f, -bh / 2f + 3f, bw / 2f - 3f, -bh / 2f + 6f, hiPaint)
                c.drawRect(-bw / 2f, -bh / 2f, bw / 2f, bh / 2f, borderPaint)
                c.drawText(chars[i].toString(), 0f, -(digitPaint.descent() + digitPaint.ascent()) / 2f, digitPaint)
                c.restore()
            }
        }

        // Objetivo dinâmico na faixa inferior
        val op = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 33f; color = col("#FEF2F2"); textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, subText, w / 2f, topH + (h - topH) / 2f - (op.descent() + op.ascent()) / 2f, op, 2f, 2f, col("#450A0A"))
        return bmp
    }

    fun statBoxBitmap(
        context: Context,
        label: String,
        value: String,
        w: Int = 248,
        h: Int = 112,
        borderHex: String = "#2B2740",
        bgHex: String = "#1C1A28",
        valHex: String = "#F2F0FA"
    ): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false }
        p.color = col(borderHex)
        p.style = Paint.Style.FILL
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.color = col(bgHex)
        c.drawRect(4f, 4f, w - 4f, h - 4f, p)

        // Usa fonte retroFont para acentos como "Í" em INÍCIO ficarem 100% nítidos e sem corte!
        val lp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 31f; color = col("#A69EC9"); textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, label, w / 2f, 40f, lp, 2f, 2f)

        val vp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context); textSize = 22f; color = col(valHex); textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, value, w / 2f, 86f, vp, 3f, 3f)
        return bmp
    }

    fun progressBarBitmap(context: Context, pct: Int, leftText: String, rightText: String, w: Int = 780, h: Int = 88): Bitmap {
        val safe = pct.coerceIn(0, 100)
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)

        drawPixelIcon32(c, "scale", 4f, 5f, 30f)
        val ew = 38f

        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 33f; color = col("#F4F1FF"); textAlign = Paint.Align.LEFT
        }
        drawShadowText(c, leftText, 4f + ew, 31f, tp, 2f, 2f)

        val rp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 33f; color = col("#F4F1FF"); textAlign = Paint.Align.RIGHT
        }
        drawShadowText(c, rightText, w - 4f, 31f, rp, 2f, 2f)

        // .pixel-bar.xp-bar com respiro inferior de 10px para não colar na borda do widget
        val p = Paint().apply { isAntiAlias = false; style = Paint.Style.FILL }
        p.color = Color.BLACK
        c.drawRect(0f, 44f, w.toFloat(), 78f, p)
        p.color = col("#362F59")
        c.drawRect(4f, 48f, w - 4f, 74f, p)
        p.color = col("#110E1C")
        c.drawRect(8f, 52f, w - 8f, 70f, p)

        if (safe > 0) {
            val fillW = (w - 16f) * (safe / 100f)
            val fp = Paint().apply {
                isAntiAlias = false
                style = Paint.Style.FILL
                shader = LinearGradient(8f, 0f, 8f + max(1f, fillW), 0f, col("#CA8A04"), col("#FACC15"), Shader.TileMode.CLAMP)
            }
            c.drawRect(8f, 52f, 8f + fillW, 70f, fp)
        }
        return bmp
    }

    // ===== 3. WIDGET MISSÕES DIÁRIAS (1:1 com widget-missions.html + sprites.js!) =====

    private data class SkinDef(val id: String, val base: String, val shade: String)
    private data class HairDef(val id: String, val base: String, val shade: String, val hi: String)
    private data class OutfitDef(val id: String, val base: String, val shade: String, val trim: String, val shield: String)
    private data class ArmorColor(val base: String, val shade: String, val trim: String)
    private data class WeaponColor(val blade: String, val glow: String)

    private val SKINS = listOf(
        SkinDef("clara", "#fbd3b6", "#e0a580"),
        SkinDef("media", "#d99b6c", "#ad6e42"),
        SkinDef("morena", "#a66a42", "#784524"),
        SkinDef("retinta", "#6e3f24", "#472411")
    )
    private val HAIRS = listOf(
        HairDef("castanho", "#8c3b23", "#592012", "#d97b4a"),
        HairDef("preto", "#252138", "#120f1c", "#4c456e"),
        HairDef("loiro", "#eab308", "#a16207", "#fef08a"),
        HairDef("ruivo", "#c2410c", "#7c2d12", "#fb923c"),
        HairDef("azul", "#2563eb", "#1e3a8a", "#60a5fa"),
        HairDef("branco", "#cbd5e1", "#64748b", "#ffffff")
    )
    private val OUTFITS = listOf(
        OutfitDef("azul", "#5b67a8", "#353e73", "#9aa8e8", "#d96b27"),
        OutfitDef("vermelho", "#c43b3b", "#7a1c1c", "#f87171", "#eab308"),
        OutfitDef("verde", "#2b8a4e", "#15522c", "#6ee7b7", "#d97706"),
        OutfitDef("roxo", "#7c3aed", "#3b0764", "#c4b5fd", "#a855f7"),
        OutfitDef("dourado", "#d99b1e", "#854d0e", "#fef08a", "#dc2626"),
        OutfitDef("preto", "#3f4756", "#181c24", "#94a3b8", "#38bdf8")
    )
    private val ARMOR_COLORS = mapOf(
        "arm_couro" to ArmorColor("#92400e", "#451a03", "#fbbf24"),
        "arm_bronze" to ArmorColor("#b45309", "#78350f", "#fde68a"),
        "arm_ferro" to ArmorColor("#64748b", "#334155", "#e2e8f0"),
        "arm_esmeralda" to ArmorColor("#15803d", "#14532d", "#4ade80"),
        "arm_paladino" to ArmorColor("#2563eb", "#1e3a8a", "#facc15"),
        "arm_sombria" to ArmorColor("#581c87", "#2e1065", "#e879f9"),
        "arm_dragao" to ArmorColor("#dc2626", "#7f1d1d", "#fde047"),
        "arm_celestial" to ArmorColor("#eab308", "#713f12", "#38bdf8"),
        "arm_imperial" to ArmorColor("#0e7490", "#164e63", "#fde047"),
        "arm_eterna66" to ArmorColor("#7c3aed", "#3b0764", "#fef08a")
    )
    private val WEAPON_COLORS = mapOf(
        "wpn_madeira" to WeaponColor("#b45309", "#fde68a"),
        "wpn_ferro" to WeaponColor("#cbd5e1", "#ffffff"),
        "wpn_halter" to WeaponColor("#38bdf8", "#e0f2fe"),
        "wpn_esmeralda" to WeaponColor("#4ade80", "#dcfce7"),
        "wpn_runica" to WeaponColor("#c084fc", "#f3e8ff"),
        "wpn_solar" to WeaponColor("#facc15", "#fef9c3"),
        "wpn_lendaria" to WeaponColor("#f43f5e", "#fecdd3"),
        "wpn_cosmica" to WeaponColor("#22d3ee", "#ffffff"),
        "wpn_solarsup" to WeaponColor("#fde047", "#ffffff"),
        "wpn_estelar" to WeaponColor("#e879f9", "#ffffff")
    )

    private fun drawTerrain160x100(c: Canvas, w: Int, h: Int, terrainId: String) {
        val sx = w / 160f
        val sy = h / 100f
        val p = Paint().apply { isAntiAlias = false; style = Paint.Style.FILL }
        fun px(x: Int, y: Int, pw: Int, ph: Int, colorInt: Int) {
            p.color = colorInt
            c.drawRect(
                floor(x * sx),
                floor(y * sy),
                ceil((x + pw) * sx),
                ceil((y + ph) * sy),
                p
            )
        }
        fun pxH(x: Int, y: Int, pw: Int, ph: Int, hex: String) = px(x, y, pw, ph, col(hex))

        when (terrainId) {
            "floresta" -> {
                pxH(0, 0, 160, 68, "#0b241c"); pxH(0, 32, 160, 36, "#143b2c")
                pxH(128, 10, 14, 14, "#fef9c3"); pxH(132, 12, 10, 10, "#0b241c")
                for (tx in listOf(10, 36, 108, 136)) {
                    pxH(tx + 6, 36, 6, 34, "#3b2418"); pxH(tx, 18, 18, 22, "#15522c")
                    pxH(tx + 2, 12, 14, 10, "#228a46"); pxH(tx + 4, 14, 5, 4, "#4ade80")
                }
                pxH(0, 68, 160, 32, "#2d1f16"); pxH(0, 66, 160, 8, "#2b6b38")
                pxH(24, 72, 6, 4, "#ef4444"); pxH(26, 76, 2, 4, "#fef08a")
                pxH(126, 74, 5, 3, "#38bdf8"); pxH(127, 77, 2, 3, "#e0f2fe")
                for ((fx, fy) in listOf(22 to 40, 54 to 28, 104 to 48, 142 to 38, 68 to 20)) pxH(fx, fy, 2, 2, "#fef08a")
            }
            "lago" -> {
                pxH(0, 0, 160, 60, "#082f49"); pxH(0, 26, 160, 34, "#0c4a6e")
                pxH(0, 20, 42, 44, "#334155"); pxH(118, 22, 42, 42, "#334155")
                pxH(0, 18, 42, 6, "#15803d"); pxH(118, 20, 42, 6, "#15803d")
                pxH(64, 16, 32, 52, "#0ea5e9"); pxH(68, 16, 6, 52, "#bae6fd"); pxH(84, 16, 4, 52, "#e0f2fe")
                pxH(0, 64, 160, 36, "#0369a1"); pxH(0, 64, 160, 4, "#7dd3fc")
                for (i in 0 until 8) pxH(14 + i * 20, 74 + (i % 2) * 8, 10, 2, "#bae6fd")
            }
            "cozinha_br" -> {
                pxH(0, 0, 160, 64, "#3b241c"); pxH(0, 10, 160, 2, "#78350f")
                pxH(62, 14, 36, 26, "#facc15"); pxH(64, 16, 32, 22, "#38bdf8"); pxH(79, 16, 2, 22, "#78350f")
                pxH(10, 26, 40, 3, "#92400e"); pxH(14, 18, 8, 8, "#facc15"); pxH(26, 20, 10, 6, "#fb923c")
                pxH(110, 26, 40, 3, "#92400e"); pxH(114, 18, 10, 8, "#94a3b8"); pxH(128, 19, 8, 7, "#4ade80")
                pxH(0, 64, 160, 36, "#78350f"); pxH(0, 62, 160, 5, "#d97706")
                pxH(20, 58, 14, 4, "#cbd5e1"); pxH(24, 52, 2, 4, "#f8fafc"); pxH(28, 50, 2, 4, "#f8fafc")
            }
            "vulcao" -> {
                pxH(0, 0, 160, 64, "#2b0d12"); pxH(0, 32, 160, 32, "#5c1414")
                pxH(10, 36, 34, 30, "#1e1b24"); pxH(20, 22, 16, 16, "#271e2e")
                pxH(112, 34, 40, 32, "#1e1b24"); pxH(124, 20, 18, 16, "#271e2e")
                pxH(0, 64, 160, 36, "#3b1512"); pxH(0, 74, 160, 6, "#ea580c")
                pxH(16, 76, 40, 3, "#fde047"); pxH(96, 75, 48, 3, "#fde047")
                for ((ex, ey) in listOf(24 to 16, 48 to 30, 92 to 20, 134 to 28, 72 to 12)) pxH(ex, ey, 2, 2, "#fb923c")
            }
            "arena_ferro" -> {
                pxH(0, 0, 160, 66, "#141724")
                for (cx in listOf(14, 44, 108, 138)) {
                    pxH(cx, 10, 10, 56, "#475569"); pxH(cx + 2, 10, 3, 56, "#94a3b8"); pxH(cx - 2, 8, 14, 4, "#cbd5e1")
                }
                pxH(26, 14, 12, 22, "#b91c1c"); pxH(122, 14, 12, 22, "#b91c1c")
                pxH(30, 42, 4, 12, "#78350f"); pxH(29, 36, 6, 6, "#fb923c"); pxH(31, 35, 2, 4, "#fef08a")
                pxH(126, 42, 4, 12, "#78350f"); pxH(125, 36, 6, 6, "#fb923c"); pxH(127, 35, 2, 4, "#fef08a")
                pxH(0, 66, 160, 34, "#272c3d"); pxH(0, 64, 160, 4, "#64748b")
            }
            "palacio" -> {
                pxH(0, 0, 160, 66, "#2a0f26")
                pxH(56, 8, 48, 42, "#facc15"); pxH(60, 12, 40, 34, "#7e22ce"); pxH(72, 20, 16, 16, "#facc15")
                for (cx in listOf(12, 34, 118, 140)) {
                    pxH(cx, 8, 8, 58, "#e2e8f0"); pxH(cx - 1, 8, 10, 4, "#facc15"); pxH(cx - 1, 62, 10, 4, "#facc15")
                }
                pxH(0, 66, 160, 34, "#3b1526"); pxH(44, 66, 72, 34, "#b91c1c")
                pxH(48, 66, 3, 34, "#facc15"); pxH(109, 66, 3, 34, "#facc15")
            }
            "galaxia" -> {
                pxH(0, 0, 160, 100, "#07061a")
                px(18, 16, 62, 32, Color.argb(76, 147, 51, 234))
                px(70, 30, 74, 34, Color.argb(71, 14, 165, 233))
                pxH(118, 18, 18, 18, "#a855f7"); pxH(120, 20, 10, 8, "#d8b4fe"); pxH(108, 26, 38, 3, "#fde047")
                for (i in 0 until 36) {
                    val sz = if (i % 5 == 0) 2 else 1
                    pxH((i * 29 + 7) % 156, (i * 17 + 5) % 94, sz, sz, "#f8fafc")
                }
                pxH(20, 18, 16, 2, "#38bdf8"); pxH(0, 70, 160, 30, "#170f36"); pxH(0, 68, 160, 3, "#c084fc")
            }
            "templo_66" -> {
                pxH(0, 0, 160, 68, "#1e1b4b")
                px(64, 0, 32, 68, Color.argb(46, 253, 224, 71))
                px(48, 0, 64, 52, Color.argb(31, 250, 204, 21))
                pxH(68, 14, 24, 24, "#facc15"); pxH(72, 18, 16, 16, "#fef9c3")
                for (cx in listOf(10, 32, 120, 142)) {
                    pxH(cx, 18, 9, 48, "#f1f5f9"); pxH(cx + 1, 18, 3, 48, "#cbd5e1")
                    pxH(cx - 2, 14, 13, 4, "#facc15"); pxH(cx - 2, 64, 13, 4, "#facc15")
                }
                pxH(0, 68, 160, 32, "#451a03"); pxH(0, 66, 160, 6, "#facc15"); pxH(0, 72, 160, 2, "#fef08a")
            }
            else -> {
                // Default: Academia 32-bit (1:1 com Image 4!)
                pxH(0, 0, 160, 66, "#191b33")
                for (wx in listOf(14, 58, 108)) {
                    pxH(wx, 14, 34, 26, "#0f172a"); pxH(wx + 2, 16, 30, 22, "#1e293b")
                    pxH(wx + 6, 26, 4, 12, "#334155"); pxH(wx + 18, 22, 6, 16, "#334155")
                    pxH(wx + 22, 24, 2, 2, "#facc15")
                }
                pxH(18, 52, 28, 3, "#94a3b8"); pxH(16, 48, 5, 11, "#475569"); pxH(43, 48, 5, 11, "#475569")
                pxH(118, 50, 26, 4, "#64748b"); pxH(116, 45, 5, 14, "#334155"); pxH(141, 45, 5, 14, "#334155")
                pxH(0, 66, 160, 34, "#271e24"); pxH(0, 64, 160, 4, "#475569")
            }
        }
    }

    data class HeroMoodInfo(val id: String, val iconKey: String, val label: String)

    /**
     * 1:1 com getHeroMoodState() em src/data.js!
     * Mesma ordem de prioridade: supercharged -> dehydrated -> pumped -> sluggish -> normal.
     */
    fun computeHeroMood(state: JSONObject?): HeroMoodInfo {
        val waterGoal = max(1, state?.optInt("waterGoalMl", 2000) ?: 2000)
        val waterMl = state?.optInt("waterTodayMl", 0) ?: 0
        val waterRatio = waterMl.toDouble() / waterGoal.toDouble()

        val todayStr = CloudSync.todayKey()
        val workouts = state?.optJSONArray("workouts")
        var trainedToday = false
        var latestDate = ""
        if (workouts != null) {
            for (i in 0 until workouts.length()) {
                val d = workouts.optJSONObject(i)?.optString("date", "") ?: ""
                if (d == todayStr) trainedToday = true
                if (d > latestDate) latestDate = d
            }
        }

        val daysSinceWorkout = when {
            trainedToday -> 0
            latestDate.isNotEmpty() -> {
                try {
                    val fmt = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US)
                    val lastMs = fmt.parse(latestDate)?.time ?: 0L
                    val todayMs = fmt.parse(todayStr)?.time ?: System.currentTimeMillis()
                    max(0, kotlin.math.round((todayMs - lastMs) / 86_400_000.0).toInt())
                } catch (_: Exception) {
                    99
                }
            }
            else -> 99
        }

        // 1. Modo Pico: treinou hoje E bateu 100% da meta de água
        if (trainedToday && waterRatio >= 1.0) {
            return HeroMoodInfo("supercharged", "moodSuper", "Imparável")
        }
        // 2. Desidratado: menos de 25% da meta de água
        if (waterRatio < 0.25) {
            return HeroMoodInfo("dehydrated", "moodDehydrated", "Com sede")
        }
        // 3. Em forma / Bem hidratado: treinou hoje OU (>=75% água E treinou nos últimos 2 dias)
        if (trainedToday || (waterRatio >= 0.75 && daysSinceWorkout <= 2)) {
            return HeroMoodInfo("pumped", "moodPumped", if (trainedToday) "Em forma" else "Bem hidratado")
        }
        // 4. Enferrujado: 3+ dias sem treinar (ou nenhum treino registrado)
        if (daysSinceWorkout >= 3) {
            val suffix = if (daysSinceWorkout < 90) " (${daysSinceWorkout}d)" else ""
            return HeroMoodInfo("sluggish", "moodSluggish", "Enferrujado$suffix")
        }
        // 5. Normal / Pronto
        return HeroMoodInfo("normal", "moodNormal", "Pronto")
    }

    /**
     * Port 1:1 pixel por pixel de drawHeroSprite() de src/sprites.js (com todos os 5 humores e 4 frames!).
     */
    private fun drawRealHeroSprite32(c: Canvas, ox: Float, oy: Float, sizePx: Float, state: JSONObject?, moodId: String = "normal", frameRaw: Int = 0) {
        val scale = sizePx / 32f
        val level = state?.optInt("level", 1) ?: 1
        val tier = CloudSync.getHeroTier(level).spriteTier.coerceIn(0, 11)
        val hasAura = (state?.optInt("streakWeeks", 0) ?: 0) >= 1
        val custom = state?.optJSONObject("custom")
        val isFem = custom?.optString("gender") == "fem"
        val skin = SKINS.find { it.id == custom?.optString("skin") } ?: SKINS[0]
        val hair = HAIRS.find { it.id == custom?.optString("hair") } ?: HAIRS[0]
        val outfit = OUTFITS.find { it.id == custom?.optString("outfit") } ?: OUTFITS[0]

        val equipped = state?.optJSONObject("equipped")
        val armorC = ARMOR_COLORS[equipped?.optString("armor")]
        val weaponC = WEAPON_COLORS[equipped?.optString("weapon")]

        val armBase = armorC?.base ?: outfit.base
        val armShade = armorC?.shade ?: outfit.shade
        val armTrim = armorC?.trim ?: outfit.trim
        val blade = weaponC?.blade ?: when {
            tier >= 11 -> "#e879f9"
            tier >= 8 -> "#fde047"
            tier >= 4 -> "#38bdf8"
            tier >= 2 -> "#cbd5e1"
            else -> "#9aa5be"
        }
        val bladeHi = weaponC?.glow ?: "#f8fafc"
        val o = "#110c14"
        val isWeak = moodId == "dehydrated" || moodId == "sluggish"
        val isSuper = moodId == "supercharged"
        val isPumped = moodId == "pumped"
        val frame = (frameRaw % 4 + 4) % 4
        val breatheY = if (frame == 1 || frame == 2) 1 else 0
        val slumpY = (if (isWeak) 1 else 0) + (if (isWeak) (if (frame >= 2) 1 else 0) else breatheY)
        val blink = !isWeak && frame == 3
        val capeShift = if (frame % 2 == 1) -1 else 0
        val wingLift = if (frame == 1 || frame == 2) -1 else 0

        val p = Paint().apply { isAntiAlias = false; style = Paint.Style.FILL }
        fun pxI(x: Int, y: Int, w: Int, h: Int, colorInt: Int) {
            p.color = colorInt
            c.drawRect(
                ox + floor(x * scale),
                oy + floor(y * scale),
                ox + ceil((x + w) * scale),
                oy + ceil((y + h) * scale),
                p
            )
        }
        fun px(x: Int, y: Int, w: Int, h: Int, hex: String) = pxI(x, y, w, h, col(hex))

        // Aura (desativada quando fraco; no modo Imparável a aura vem do céu no palco!)
        if (!isWeak && (tier >= 2 || hasAura || isPumped)) {
            val outerAura = when {
                isPumped && tier < 2 && !hasAura -> Color.argb(42, 56, 189, 248)
                tier >= 11 -> Color.argb(71, 232, 121, 249)
                tier >= 10 -> Color.argb(87, 253, 224, 71)
                tier >= 7 -> Color.argb(66, 56, 189, 248)
                tier >= 5 -> Color.argb(82, 250, 204, 21)
                tier >= 3 -> Color.argb(61, 192, 132, 252)
                else -> Color.argb(46, 56, 189, 248)
            }
            pxI(3, 2, 26, 28, outerAura)
            pxI(1, 6, 30, 20, outerAura)
            if (tier >= 7) pxI(5, 4, 22, 24, Color.argb(56, 250, 204, 21))
            if (tier >= 5) {
                px(2, 4, 2, 2, "#fef08a"); px(28, 6, 2, 2, "#fef08a"); px(27, 22, 2, 2, "#fde047")
            }
            if (tier >= 11) {
                px(3, 14, 2, 2, "#e879f9"); px(28, 12, 2, 2, "#38bdf8"); px(14, 0, 4, 1, "#ffffff")
            }
        }

        if (tier >= 11) {
            px(9, 0 + slumpY, 14, 1, "#fef08a"); px(8, 1 + slumpY, 2, 1, "#facc15"); px(22, 1 + slumpY, 2, 1, "#facc15")
        }

        if (tier >= 6) {
            val wMain = if (tier >= 11) "#facc15" else if (tier >= 10) "#f8fafc" else "#7c3aed"
            val wShade = if (tier >= 11) "#b45309" else if (tier >= 10) "#fde047" else "#3b0764"
            val wHi = if (tier >= 11) "#fef9c3" else if (tier >= 10) "#ffffff" else "#c084fc"
            px(0, 9 + wingLift, 6, 12, o); px(1, 10 + wingLift, 5, 10, wMain); px(1, 10 + wingLift, 4, 2, wHi); px(2, 16 + wingLift, 4, 3, wShade)
            px(26, 9 + wingLift, 6, 12, o); px(26, 10 + wingLift, 5, 10, wMain); px(27, 10 + wingLift, 4, 2, wHi); px(26, 16 + wingLift, 4, 3, wShade)
            if (tier >= 10) { px(0, 6 + wingLift, 4, 4, wHi); px(28, 6 + wingLift, 4, 4, wHi) }
        }

        // Ground shadow
        pxI(7, 29, 17, 2, Color.argb(122, 0, 0, 0))

        // Cape
        if (tier >= 3) {
            val capeCol = if (tier >= 9) "#991b1b" else if (tier >= 5) "#b91c1c" else armShade
            val capeTrim = if (tier >= 4) "#facc15" else armTrim
            val capeX = (if (tier >= 9) 4 else 6) + capeShift
            val capeW = if (tier >= 9) 19 else 15
            px(capeX, 17, capeW, 12, o)
            px(capeX + 1, 18, capeW - 2, 10, capeCol)
            px(capeX + 1, 27, capeW - 2, 1, capeTrim)
            if (tier >= 9) {
                px(capeX + 2, 19, 1, 8, "#facc15"); px(capeX + capeW - 3, 19, 1, 8, "#facc15")
            }
        }

        if (isFem) {
            px(6, 8 + slumpY, 5, 13, o); px(7, 9 + slumpY, 4, 11, hair.shade); px(8, 10 + slumpY, 2, 8, hair.base)
        }

        // Boots & Greaves
        px(8, 25, 6, 5, o); px(16, 25, 6, 5, o)
        px(9, 25, 4, 4, armShade); px(17, 25, 4, 4, armShade)
        px(9, 27, 5, 2, armBase); px(17, 27, 5, 2, armBase)
        if (tier >= 2) {
            px(10, 26, 2, 2, "#facc15"); px(18, 26, 2, 2, "#facc15")
        } else {
            px(10, 27, 2, 1, armTrim); px(18, 27, 2, 1, armTrim)
        }

        // Torso
        val torsoW = if (tier >= 2) 14 else 12
        val torsoX = if (tier >= 2) 8 else 9
        px(torsoX, 18, torsoW, 8, o)
        px(torsoX + 1, 19, torsoW - 2, 6, armBase)
        px(torsoX + 1, 22, torsoW - 2, 3, armShade)
        px(torsoX + 2, 19, torsoW - 5, 2, armTrim)

        // Shoulder Pauldrons
        if (tier >= 1) {
            val pCol = if (tier >= 8) "#fb923c" else if (tier >= 4) "#facc15" else armTrim
            px(torsoX - 1, 17, 4, 4, o); px(torsoX, 18, 3, 2, pCol)
            px(torsoX + torsoW - 3, 17, 4, 4, o); px(torsoX + torsoW - 3, 18, 3, 2, pCol)
            if (tier >= 8) {
                px(torsoX - 1, 15, 2, 2, "#fef08a"); px(torsoX + torsoW - 1, 15, 2, 2, "#fef08a")
            }
        }

        if (isFem) {
            px(torsoX, 23, torsoW, 2, armBase); px(torsoX + 1, 24, torsoW - 2, 1, armTrim)
        }
        px(torsoX + 1, 22, torsoW - 2, 2, "#181426")
        px(15, 22, 2, 2, "#facc15")

        // Head (acompanha slumpY + 5 humores + piscar no frame 3!)
        val hY = slumpY
        px(10, 7 + hY, 13, 12, o)
        px(11, 8 + hY, 11, 10, skin.base)
        px(11, 15 + hY, 11, 3, skin.shade)
        when {
            moodId == "dehydrated" -> {
                px(14, 13 + hY, 3, 2, "#ffffff"); px(19, 13 + hY, 3, 2, "#ffffff")
                px(15, 13 + hY, 2, 2, "#2d1b24"); px(20, 13 + hY, 2, 2, "#2d1b24")
                if (isFem) { px(13, 13 + hY, 1, 1, o); px(22, 13 + hY, 1, 1, o) }
                px(14, 12 + hY, 3, 1, skin.shade); px(19, 12 + hY, 3, 1, skin.shade)
                pxI(14, 15 + hY, 3, 1, Color.argb(115, 99, 76, 122)); pxI(19, 15 + hY, 3, 1, Color.argb(115, 99, 76, 122))
                px(14, 11 + hY, 2, 1, hair.shade); px(20, 11 + hY, 2, 1, hair.shade)
                px(16, 16 + hY, 3, 2, "#5c1a24"); px(17, 17 + hY, 1, 1, "#f87171")
            }
            moodId == "sluggish" -> {
                px(14, 13 + hY, 3, 1, "#ffffff"); px(19, 13 + hY, 3, 1, "#ffffff")
                px(15, 13 + hY, 2, 1, "#1e1018"); px(20, 13 + hY, 2, 1, "#1e1018")
                if (isFem) { px(13, 13 + hY, 1, 1, o); px(22, 13 + hY, 1, 1, o) }
                px(14, 12 + hY, 3, 1, hair.shade); px(19, 12 + hY, 3, 1, hair.shade)
                px(16, 16 + hY, 3, 1, "#7c4d3a")
            }
            blink -> {
                px(14, 14 + hY, 3, 1, "#1e1018"); px(19, 14 + hY, 3, 1, "#1e1018")
                if (isFem) { px(13, 14 + hY, 1, 1, o); px(22, 14 + hY, 1, 1, o) }
                px(14, 11 + hY, 3, 1, hair.shade); px(19, 11 + hY, 3, 1, hair.shade)
                if (isSuper || isPumped) { px(15, 16 + hY, 5, 1, "#8c4a32"); px(16, 16 + hY, 3, 1, "#ffffff") }
                else px(16, 16 + hY, 3, 1, "#9e6248")
            }
            else -> {
                px(14, 12 + hY, 3, 3, "#ffffff"); px(19, 12 + hY, 3, 3, "#ffffff")
                val iris = if (isSuper) "#0284c7" else if (tier >= 11) "#7c3aed" else "#1e1018"
                px(15, 12 + hY, 2, 3, iris); px(20, 12 + hY, 2, 3, iris)
                px(15, 12 + hY, 1, 1, "#ffffff"); px(20, 12 + hY, 1, 1, "#ffffff")
                if (isSuper) { px(16, 14 + hY, 1, 1, "#fef08a"); px(21, 14 + hY, 1, 1, "#fef08a") }
                if (isFem) {
                    px(13, 12 + hY, 1, 1, o); px(22, 12 + hY, 1, 1, o)
                    pxI(13, 15 + hY, 2, 1, Color.argb(115, 248, 113, 113))
                    pxI(20, 15 + hY, 2, 1, Color.argb(115, 248, 113, 113))
                }
                px(14, 11 + hY, 3, 1, hair.shade); px(19, 11 + hY, 3, 1, hair.shade)
                if (isSuper || isPumped) { px(15, 16 + hY, 5, 1, "#8c4a32"); px(16, 16 + hY, 3, 1, "#ffffff") }
                else px(16, 16 + hY, 3, 1, "#9e6248")
            }
        }

        // Hair
        px(9, 4 + hY, 14, 6, o); px(10, 3 + hY, 11, 4, o); px(21, 6 + hY, 3, 6, o)
        px(10, 5 + hY, 12, 5, hair.base); px(11, 4 + hY, 9, 3, hair.base)
        px(20, 7 + hY, 3, 4, hair.base); px(10, 9 + hY, 3, 4, hair.shade)
        px(12, 5 + hY, 3, 2, hair.hi); px(17, 5 + hY, 3, 1, hair.hi)
        px(14, 8 + hY, 4, 2, hair.shade); px(18, 9 + hY, 3, 2, hair.base)
        if (isFem) {
            px(21, 10 + hY, 2, 6, hair.base); px(13, 4 + hY, 4, 1, "#f43f5e")
        }

        // Crown
        if (tier >= 3) {
            px(11, 2 + hY, 9, 3, o); px(12, 2 + hY, 7, 2, "#facc15")
            px(12, 1 + hY, 1, 1, "#fef08a")
            px(15, 1 + hY, 1, 1, if (tier >= 6) "#f43f5e" else "#38bdf8")
            px(18, 1 + hY, 1, 1, "#fef08a")
            if (tier >= 9) {
                px(10, 1 + hY, 2, 3, "#facc15"); px(19, 1 + hY, 2, 3, "#facc15"); px(15, 0 + hY, 2, 2, "#38bdf8")
            }
        }

        // Sword (abaixada quando fraco; brilho subindo no modo Imparável!)
        val swordDrop = if (isWeak) 4 else 0
        val swordTop = (when {
            tier >= 8 -> 0
            tier >= 4 -> 1
            tier >= 2 -> 2
            else -> 5
        }) + swordDrop
        val bladeH = max(8, 19 + min(2, swordDrop) - swordTop)
        px(6, swordTop, 5, bladeH, o)
        px(7, swordTop - 1, 3, 2, o)
        px(7, swordTop, 3, bladeH - 1, if (isWeak) "#64748b" else blade)
        px(8, swordTop + 1, 1, bladeH - 2, if (isWeak) "#94a3b8" else bladeHi)
        px(7, swordTop + 1, 1, bladeH - 2, "#475569")
        if (!isWeak && (tier >= 8 || isSuper)) {
            px(8, swordTop + 3, 1, 2, "#fef08a"); px(8, swordTop + 7, 1, 2, "#fef08a")
        }
        val guardY = 18 + min(2, swordDrop)
        px(3, guardY, 11, 3, o)
        px(4, guardY + 1, 9, 1, "#facc15"); px(5, guardY + 1, 7, 1, "#fef08a"); px(4, guardY + 2, 9, 1, "#b45309")
        px(6, guardY + 3, 5, 4, o); px(7, guardY + 3, 3, 3, skin.base); px(7, guardY + 6, 3, 2, "#eab308")

        // Shield
        val shY = slumpY
        px(19, 18 + shY, 10, 11, o); px(20, 28 + shY, 8, 2, o)
        px(20, 19 + shY, 8, 9, outfit.shield); px(21, 27 + shY, 6, 2, outfit.shield)
        px(21, 19 + shY, 6, 1, "#fde047"); px(20, 20 + shY, 1, 7, "#f59e0b")
        if (tier >= 7 && !isWeak) px(27, 20 + shY, 1, 7, "#38bdf8")
        px(22, 21 + shY, 4, 5, "#cbd5e1"); px(23, 21 + shY, 2, 4, "#f8fafc")
        if (tier >= 2) px(23, 22 + shY, 2, 2, "#facc15")
        if (tier >= 4) px(23, 23 + shY, 2, 1, "#38bdf8")

        // Efeitos 32-bit de estado sobre o sprite (animados por frame!)
        when {
            moodId == "dehydrated" -> {
                val dropOff = frame % 2
                px(23, 9 + dropOff, 3, 4, o); px(24, 10 + dropOff, 2, 2, "#38bdf8"); px(24, 10 + dropOff, 1, 1, "#e0f2fe")
                px(25, 14 + (if (frame >= 2) 2 else 0), 1, 2, "#38bdf8")
            }
            moodId == "sluggish" -> {
                val zLift = frame % 2
                px(24, 3 - zLift, 4, 1, "#cbd5e1"); px(26, 4 - zLift, 1, 1, "#cbd5e1")
                px(25, 5 - zLift, 1, 1, "#cbd5e1"); px(24, 6 - zLift, 4, 1, "#cbd5e1")
                if (frame >= 1) {
                    val z2 = min(1, frame - 1)
                    px(28, 1 - z2, 3, 1, "#94a3b8"); px(29, 2 - z2, 1, 1, "#94a3b8"); px(28, 3 - z2, 3, 1, "#94a3b8")
                }
            }
            isPumped -> {
                val sy = 5 - (frame % 2)
                px(25, sy, 1, 3, "#fef08a"); px(24, sy + 1, 3, 1, "#fef08a")
            }
            isSuper -> {
                val sy = 3 + (frame % 2)
                px(25, sy, 1, 5, "#fef08a"); px(23, sy + 2, 5, 1, "#fef08a"); px(25, sy + 2, 1, 1, "#ffffff")
                px(8, max(swordTop + 1, 15 - frame * 3), 1, 2, "#ffffff")
            }
        }
    }

    /**
     * Renderiza o palco 96x96 (2x = 192x192) com terreno real, moldura real,
     * todos os 5 estados de humor, feixe celestial e 4 quadros multi-frame!
     */
    fun drawHeroStageBitmap(
        state: JSONObject?,
        yOffsetPx: Float = 0f,
        frame: Int = 0,
        rotDeg: Float = 0f,
        scaleX: Float = 1f,
        scaleY: Float = 1f
    ): Bitmap {
        val size = 192
        val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)

        val custom = state?.optJSONObject("custom")
        val terrainId = custom?.optString("terrain", "academia") ?: "academia"
        val frameId = custom?.optString("frame", "padrao") ?: "padrao"
        val mood = computeHeroMood(state)

        drawTerrain160x100(c, size, size, terrainId)

        // Feixe de luz celestial no modo Imparável (pulsa levemente entre frames!)
        if (mood.id == "supercharged") {
            val alphaBoost = if (frame % 2 == 1) 140 else 112
            val beam = Path().apply {
                moveTo(size * 0.30f, 0f); lineTo(size * 0.70f, 0f)
                lineTo(size * 0.88f, size.toFloat()); lineTo(size * 0.12f, size.toFloat()); close()
            }
            c.drawPath(beam, Paint(Paint.ANTI_ALIAS_FLAG).apply {
                shader = LinearGradient(0f, 0f, 0f, size.toFloat(), Color.argb(alphaBoost, 254, 240, 138), Color.argb(14, 56, 189, 248), Shader.TileMode.CLAMP)
            })
            val core = Path().apply {
                moveTo(size * 0.42f, 0f); lineTo(size * 0.58f, 0f)
                lineTo(size * 0.68f, size.toFloat()); lineTo(size * 0.32f, size.toFloat()); close()
            }
            c.drawPath(core, Paint(Paint.ANTI_ALIAS_FLAG).apply {
                shader = LinearGradient(0f, 0f, 0f, size.toFloat(), Color.argb(alphaBoost - 15, 255, 255, 255), Color.argb(0, 254, 240, 138), Shader.TileMode.CLAMP)
            })
        }

        // wm-hero é 84x84 dentro de 96x96 => 168x168 centralizado em 192x192
        val heroSize = 168f
        val ox = (size - heroSize) / 2f
        val oy = (size - heroSize) / 2f + yOffsetPx
        val pivotX = size / 2f
        val pivotY = size * 0.78f
        c.save()
        c.translate(pivotX, pivotY)
        if (rotDeg != 0f) c.rotate(rotDeg)
        if (scaleX != 1f || scaleY != 1f) c.scale(scaleX, scaleY)
        c.translate(-pivotX, -pivotY)
        drawRealHeroSprite32(c, ox, oy, heroSize, state, mood.id, frame)
        c.restore()

        // Molduras ornamentadas 1:1 com styles.css (.frame-*)
        val (outerHex, innerHex) = when (frameId) {
            "bronze_gota" -> "#d97706" to "#78350f"
            "esmeralda_folha" -> "#4ade80" to "#14532d"
            "rubi_chama" -> "#f43f5e" to "#fb923c"
            "ferro_forjado" -> "#94a3b8" to "#1e293b"
            "chef_br" -> "#facc15" to "#16a34a"
            "safira_onda" -> "#38bdf8" to "#0284c7"
            "ouro_royal" -> "#facc15" to "#991b1b"
            "cosmica_neon" -> "#c084fc" to "#38bdf8"
            "guilda_real" -> "#facc15" to "#dc2626"
            "suprema_66" -> "#fef08a" to "#e879f9"
            else -> "#5c548a" to "#0e0b18"
        }
        val sp = Paint().apply { isAntiAlias = false; style = Paint.Style.STROKE }
        sp.color = col(outerHex); sp.strokeWidth = 6f
        c.drawRect(3f, 3f, size - 3f, size - 3f, sp)
        sp.color = col(innerHex); sp.strokeWidth = 3f
        c.drawRect(7.5f, 7.5f, size - 7.5f, size - 7.5f, sp)

        return bmp
    }

    /**
     * Bloco de texto à direita do Herói no widget-missions.html (1:1 com Image 4):
     * - Nome + Rank em BRANCO Press Start 2P
     * - Nv • Energia • Streak em lavanda VT323
     * - Dragão do Sedentarismo em amarelo claro VT323 (com quebra automática em 2 linhas!)
     */
    fun heroInfoBitmap(context: Context, nameRank: String, lv: Int, energy: Int, mood: HeroMoodInfo, royalLine: String, w: Int = 560, h: Int = 160): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)

        val np = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context); textSize = 22f; color = col("#F4F1FF"); textAlign = Paint.Align.LEFT
        }
        drawShadowText(c, nameRank, 4f, 32f, np, 3f, 3f)

        val mp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 33f; color = col("#A69EC9"); textAlign = Paint.Align.LEFT
        }
        var mx = 4f
        val p1 = "Nv $lv • "
        drawShadowText(c, p1, mx, 72f, mp, 2f, 2f); mx += mp.measureText(p1)
        drawPixelIcon32(c, "energy", mx, 48f, 28f); mx += 32f
        val p2 = "$energy/4 • "
        drawShadowText(c, p2, mx, 72f, mp, 2f, 2f); mx += mp.measureText(p2)
        drawPixelIcon32(c, mood.iconKey, mx, 48f, 28f); mx += 32f
        drawShadowText(c, mood.label, mx, 72f, mp, 2f, 2f)

        val rp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 31f; color = col("#FEF08A"); textAlign = Paint.Align.LEFT
        }
        var rx = 4f
        drawPixelIcon32(c, "royal", rx, 86f, 28f)
        rx += 34f

        val cleanRoyal = royalLine.trim()
        val maxLineW = w - rx - 6f
        if (rp.measureText(cleanRoyal) <= maxLineW) {
            drawShadowText(c, cleanRoyal, rx, 112f, rp, 2f, 2f)
        } else {
            val words = cleanRoyal.split(" ")
            var line1 = ""
            var line2 = ""
            for (word in words) {
                val cand = if (line1.isEmpty()) word else "$line1 $word"
                if (line2.isEmpty() && rp.measureText(cand) <= maxLineW) {
                    line1 = cand
                } else {
                    line2 = if (line2.isEmpty()) word else "$line2 $word"
                }
            }
            drawShadowText(c, line1, rx, 112f, rp, 2f, 2f)
            drawShadowText(c, line2, 4f, 146f, rp, 2f, 2f)
        }
        return bmp
    }

    /**
     * Card de missão 1:1 com .quest-item / .quest-item.done de styles.css (Image 4):
     * Checkbox quadrado real (#151126 + borda #5c548a, ou #4ade80 + borda #000 + check preto),
     * título branco VT323, e recompensa dourada (+20 XP / FEITO!) à direita.
     */
    fun questItemBitmap(
        context: Context,
        done: Boolean,
        title: String,
        reward: String,
        w: Int = 780,
        h: Int = 72
    ): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false }

        p.style = Paint.Style.FILL
        p.color = if (done) col("#4ADE80") else col("#0F0C1A")
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)

        p.color = if (done) col("#1A2D28") else col("#282342")
        c.drawRect(4f, 4f, w - 4f, h - 4f, p)

        // Checkbox quadrado .quest-check (40x40 em 2x)
        val cbSize = 40f
        val cbL = 18f
        val cbT = (h - cbSize) / 2f
        p.color = if (done) Color.BLACK else col("#5C548A")
        c.drawRect(cbL, cbT, cbL + cbSize, cbT + cbSize, p)
        p.color = if (done) col("#4ADE80") else col("#151126")
        c.drawRect(cbL + 4f, cbT + 4f, cbL + cbSize - 4f, cbT + cbSize - 4f, p)

        if (done) {
            val ck = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = col("#062111")
                style = Paint.Style.STROKE
                strokeWidth = 4.5f
                strokeCap = Paint.Cap.SQUARE
            }
            val path = Path().apply {
                moveTo(cbL + 10f, cbT + 21f)
                lineTo(cbL + 17f, cbT + 29f)
                lineTo(cbL + 31f, cbT + 12f)
            }
            c.drawPath(path, ck)
        }

        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 35f; color = col("#F4F1FF"); textAlign = Paint.Align.LEFT
        }
        val tBase = h / 2f - (tp.descent() + tp.ascent()) / 2f
        drawShadowText(c, title, cbL + cbSize + 16f, tBase, tp, 2f, 2f)

        val rp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 33f; color = col("#FACC15"); textAlign = Paint.Align.RIGHT
        }
        val rBase = h / 2f - (rp.descent() + rp.ascent()) / 2f
        drawShadowText(c, if (done) "FEITO!" else reward, w - 18f, rBase, rp, 2f, 2f)

        return bmp
    }

    // ===== 4. WIDGET TREINO & COMBO (1:1 com widget-workout.html, Image 3!) =====

    fun workoutLabelBitmap(context: Context, w: Int = 220, h: Int = 68): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context); textSize = 20f; color = col("#F4F1FF"); textAlign = Paint.Align.LEFT
        }
        val base = h / 2f - (tp.descent() + tp.ascent()) / 2f
        drawShadowText(c, "Treino:", 4f, base, tp, 2.5f, 2.5f)
        return bmp
    }

    fun workoutSelectBoxBitmap(context: Context, iconKey: String, name: String, w: Int = 540, h: Int = 68): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false; style = Paint.Style.FILL }
        p.color = col("#5C548A")
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.color = col("#130F22")
        c.drawRect(4f, 4f, w - 4f, h - 4f, p)

        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply { typeface = retroFont(context); textSize = 36f; color = col("#F4F1FF") }
        val cy = h / 2f
        val iconSz = 36f
        drawPixelIcon32(c, iconKey, 18f, cy - iconSz / 2f, iconSz)
        val tx = 18f + iconSz + 12f
        drawShadowText(c, name, tx, cy - (tp.descent() + tp.ascent()) / 2f, tp, 2f, 2f)

        // Chevron à direita igual ao <select>
        val chev = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = col("#F4F1FF"); style = Paint.Style.STROKE; strokeWidth = 4f; strokeCap = Paint.Cap.ROUND
        }
        val cx = w - 28f
        val path = Path().apply {
            moveTo(cx - 9f, cy - 4f); lineTo(cx, cy + 5f); lineTo(cx + 9f, cy - 4f)
        }
        c.drawPath(path, chev)
        return bmp
    }

    fun durationHeaderBitmap(context: Context, mins: Int, w: Int = 780, h: Int = 48): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val cy = h / 2f
        val iconSz = 30f
        drawPixelIcon32(c, "clock", 4f, cy - iconSz / 2f, iconSz)

        val lp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context); textSize = 19f; color = col("#F4F1FF"); textAlign = Paint.Align.LEFT
        }
        drawShadowText(c, "Duração:", 4f + iconSz + 10f, cy - (lp.descent() + lp.ascent()) / 2f, lp, 2.5f, 2.5f)

        val rp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context); textSize = 22f; color = col("#FACC15"); textAlign = Paint.Align.RIGHT
        }
        drawShadowText(c, "$mins min", w - 4f, cy - (rp.descent() + rp.ascent()) / 2f, rp, 3f, 3f)
        return bmp
    }

    fun durationSliderBitmap(mins: Int, w: Int = 780, h: Int = 46): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val pad = 20f
        val cy = h / 2f
        val trackH = 14f
        val trackRect = RectF(pad, cy - trackH / 2f, w - pad, cy + trackH / 2f)

        // Trilho escuro com borda cinza
        c.drawRoundRect(trackRect, 8f, 8f, Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = col("#3B374F"); style = Paint.Style.FILL
        })
        c.drawRoundRect(trackRect, 8f, 8f, Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = col("#6B648A"); style = Paint.Style.STROKE; strokeWidth = 2.5f
        })

        val frac = ((mins.coerceIn(5, 120) - 5f) / 115f).coerceIn(0f, 1f)
        val thumbX = pad + (w - 2 * pad) * frac

        // Preenchimento amarelo até o thumb
        val fillRect = RectF(pad, cy - trackH / 2f, max(pad + 8f, thumbX), cy + trackH / 2f)
        c.drawRoundRect(fillRect, 8f, 8f, Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = col("#EAB308"); style = Paint.Style.FILL
        })

        // Bolinha dourada (thumb)
        c.drawCircle(thumbX, cy, 16f, Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = col("#CA8A04"); style = Paint.Style.FILL
        })
        c.drawCircle(thumbX, cy, 14f, Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = col("#FACC15"); style = Paint.Style.FILL
        })
        return bmp
    }

    fun comboListBitmap(context: Context, combo: List<ComboEntry>, w: Int = 780, h: Int = 76): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)

        if (combo.isEmpty()) {
            val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                typeface = retroFont(context); textSize = 31f; color = col("#A69EC9"); textAlign = Paint.Align.LEFT
            }
            val l1a = "Treino Híbrido: toque em "
            val l1b = " ADICIONAR para somar"
            drawShadowText(c, l1a, 4f, 30f, tp, 2f, 2f)
            val xPlus = 4f + tp.measureText(l1a)
            drawPixelPlus(c, xPlus + 11f, 20f, 8.5f, 3f)
            drawShadowText(c, l1b, xPlus + 23f, 30f, tp, 2f, 2f)
            drawShadowText(c, "2+ treinos na mesma sessão.", 4f, 66f, tp, 2f, 2f)
        } else {
            // .session-chip (#251f40 + borda dourada #facc15)
            val p = Paint().apply { isAntiAlias = false; style = Paint.Style.FILL }
            p.color = col("#FACC15")
            c.drawRect(0f, 4f, w.toFloat(), h - 4f, p)
            p.color = col("#251F40")
            c.drawRect(4f, 8f, w - 4f, h - 8f, p)

            val summary = combo.mapIndexed { idx, e ->
                val o = CloudSync.WORKOUT_OPTIONS[e.typeIdx.coerceIn(0, CloudSync.WORKOUT_OPTIONS.lastIndex)]
                "${idx + 1}. ${o.shortName} (${e.minutes}m)"
            }.joinToString(" + ")

            val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                typeface = retroFont(context); textSize = 32f; color = col("#F4F1FF"); textAlign = Paint.Align.LEFT
            }
            val base = h / 2f - (tp.descent() + tp.ascent()) / 2f
            drawShadowText(c, summary, 16f, base, tp, 2f, 2f)

            drawPixelIcon32(c, "cross", w - 42f, (h - 28f) / 2f, 28f)
        }
        return bmp
    }

    fun xpPreviewBoxBitmap(context: Context, locked: Boolean, prev: SessionPreview, w: Int = 780, h: Int = 74): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false; style = Paint.Style.FILL }
        p.color = col("#4ADE80")
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.color = if (locked) col("#142B21") else col("#15251F")
        c.drawRect(4f, 4f, w - 4f, h - 4f, p)

        val cy = h / 2f
        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 35f; color = col("#F4F1FF"); textAlign = Paint.Align.LEFT
        }
        val gp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 36f; color = col("#FACC15"); textAlign = Paint.Align.LEFT
        }
        val tBase = cy - (tp.descent() + tp.ascent()) / 2f

        if (locked) {
            drawPixelIcon32(c, "check", 16f, cy - 15f, 30f)
            gp.color = col("#4ADE80")
            drawShadowText(c, "Sessão de hoje já registrada! Volta amanhã.", 54f, tBase, gp, 2f, 2f)
            return bmp
        }

        var x = 18f
        val prefix = if (prev.comboPct > 0) "HÍBRIDO ${prev.count}x (+${prev.comboPct}%): " else "Ganhos: "
        drawShadowText(c, prefix, x, tBase, tp, 2f, 2f)
        x += tp.measureText(prefix)

        val xpTxt = "+${prev.xp} XP"
        drawShadowText(c, xpTxt, x, tBase, gp, 2.5f, 2.5f)
        x += gp.measureText(xpTxt)

        val goldTxt = "  •  +${prev.gold} "
        drawShadowText(c, goldTxt, x, tBase, tp, 2f, 2f)
        x += tp.measureText(goldTxt)

        drawPixelIcon32(c, "gold", x, cy - 14f, 28f)
        x += 30f

        val enTxt = "  •  +${prev.energy} "
        drawShadowText(c, enTxt, x, tBase, tp, 2f, 2f)
        x += tp.measureText(enTxt)

        drawPixelIcon32(c, "energy", x, cy - 14f, 28f)
        val statLabels = mapOf("str" to "FOR", "end" to "RES", "vit" to "VIT", "agi" to "AGI")
        val statSummary = prev.stats.entries.take(2).joinToString(" ") { (k, v) -> "+$v ${statLabels[k] ?: k.uppercase()}" }
        if (statSummary.isNotBlank()) {
            x += 34f
            drawShadowText(c, "• $statSummary", x, tBase, tp, 2f, 2f)
        }
        return bmp
    }

    // ===== 5. WIDGET GUILDA ROYAL — FILEIRA DE SPRITES 32-BIT DOS AMIGOS =====

    fun groupHeroesStripBitmap(context: Context, group: JSONObject?, w: Int = 780, h: Int = 152): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false; style = Paint.Style.FILL }

        val members = group?.optJSONArray("members")
        val count = members?.length() ?: 0
        if (count == 0) {
            p.color = col("#3C3463"); c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
            p.color = col("#171326"); c.drawRect(4f, 4f, w - 4f, h - 4f, p)
            val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                typeface = retroFont(context); textSize = 32f; color = col("#A69EC9"); textAlign = Paint.Align.CENTER
            }
            drawShadowText(c, "Crie ou entre em um Grupo Royal na aba Royal", w / 2f, h / 2f - (tp.descent() + tp.ascent()) / 2f, tp, 2f, 2f)
            return bmp
        }

        val showCount = min(5, count)
        val gap = 10f
        val slotW = (w - gap * (showCount - 1)) / showCount.toFloat()
        val namePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 25f; color = col("#F4F1FF"); textAlign = Paint.Align.CENTER
        }
        val pctPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context); textSize = 14f; color = col("#FEF08A"); textAlign = Paint.Align.CENTER
        }

        for (i in 0 until showCount) {
            val m = members!!.optJSONObject(i) ?: continue
            val sx = i * (slotW + gap)
            p.color = col("#3C3463"); c.drawRect(sx, 0f, sx + slotW, h.toFloat(), p)
            p.color = col("#171326"); c.drawRect(sx + 3f, 3f, sx + slotW - 3f, h - 3f, p)

            val heroObj = m.optJSONObject("hero")
            val synthState = JSONObject().apply {
                put("level", m.optInt("level", 1))
                put("streakWeeks", if (heroObj?.optBoolean("hasAura") == true) 1 else 0)
                put("custom", JSONObject().apply {
                    put("gender", heroObj?.optString("gender", "masc") ?: "masc")
                    put("skin", heroObj?.optString("skin", "clara") ?: "clara")
                    put("hair", heroObj?.optString("hair", "castanho") ?: "castanho")
                    put("outfit", heroObj?.optString("outfit", "azul") ?: "azul")
                })
            }
            val spriteSz = min(slotW - 14f, 84f)
            val ox = sx + (slotW - spriteSz) / 2f
            drawRealHeroSprite32(c, ox, 6f, spriteSz, synthState, m.optString("moodId", "normal"), 0)

            val rawName = m.optString("name", "Herói")
            val shortName = if (rawName.length > 9) rawName.take(8) + "." else rawName
            drawShadowText(c, shortName, sx + slotW / 2f, 114f, namePaint, 1.5f, 1.5f)
            drawShadowText(c, "${m.optInt("progressPct", 0)}%", sx + slotW / 2f, 139f, pctPaint, 1.5f, 1.5f)
        }
        return bmp
    }
}
