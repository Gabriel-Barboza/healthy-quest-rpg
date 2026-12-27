package com.healthyquest.rpg

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import org.json.JSONObject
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

    private fun parseHex(hex: String?, fallback: Int): Int {
        if (hex.isNullOrBlank()) return fallback
        return try { Color.parseColor(hex) } catch (_: Exception) { fallback }
    }

    private fun drawShadowText(
        c: Canvas,
        text: String,
        x: Float,
        y: Float,
        paint: Paint,
        shadowDx: Float = 3f,
        shadowDy: Float = 3f,
        shadowColor: Int = Color.BLACK
    ) {
        val orig = paint.color
        paint.color = shadowColor
        c.drawText(text, x + shadowDx, y + shadowDy, paint)
        paint.color = orig
        c.drawText(text, x, y, paint)
    }

    /**
     * Desenha ícone (com fonte padrão para emoji colorido) + texto em fonte pixel-art real.
     */
    private fun drawIconAndTextCentered(
        c: Canvas,
        emoji: String,
        text: String,
        cx: Float,
        cy: Float,
        emojiSize: Float,
        textSize: Float,
        textFont: Typeface,
        textColor: Int,
        gap: Float = 10f,
        shadow: Boolean = true
    ) {
        val ep = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.DEFAULT
            this.textSize = emojiSize
            color = textColor
            textAlign = Paint.Align.LEFT
        }
        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = textFont
            this.textSize = textSize
            color = textColor
            textAlign = Paint.Align.LEFT
        }
        val ew = if (emoji.isNotEmpty()) ep.measureText(emoji) else 0f
        val tw = if (text.isNotEmpty()) tp.measureText(text) else 0f
        val totalW = ew + (if (emoji.isNotEmpty() && text.isNotEmpty()) gap else 0f) + tw
        var x = cx - totalW / 2f
        val tBase = cy - (tp.descent() + tp.ascent()) / 2f
        val eBase = cy - (ep.descent() + ep.ascent()) / 2f
        if (emoji.isNotEmpty()) {
            c.drawText(emoji, x, eBase, ep)
            x += ew + gap
        }
        if (text.isNotEmpty()) {
            if (shadow) drawShadowText(c, text, x, tBase, tp, 2.5f, 2.5f)
            else c.drawText(text, x, tBase, tp)
        }
    }

    fun headerBitmap(
        context: Context,
        emoji: String,
        title: String,
        titleColorHex: String = "#FACC15",
        w: Int = 640,
        h: Int = 64
    ): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val ep = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.DEFAULT
            textSize = 30f
            color = Color.WHITE
            textAlign = Paint.Align.LEFT
        }
        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context)
            textSize = 23f
            color = parseHex(titleColorHex, Color.parseColor("#FACC15"))
            textAlign = Paint.Align.LEFT
        }
        val cy = h / 2f
        var x = 4f
        c.drawText(emoji, x, cy - (ep.descent() + ep.ascent()) / 2f, ep)
        x += ep.measureText(emoji) + 12f
        drawShadowText(c, title, x, cy - (tp.descent() + tp.ascent()) / 2f, tp, 3f, 3f)
        return bmp
    }

    fun pixelButtonBitmap(
        context: Context,
        emoji: String,
        label: String,
        bgHex: String,
        borderHex: String,
        textHex: String = "#FFFFFF",
        w: Int = 280,
        h: Int = 86,
        usePixelFont: Boolean = true,
        textSize: Float = 24f,
        shadowDepth: Float = 7f
    ): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false }

        // Sombra preta dura inferior/direita (estilo styles.css)
        p.color = Color.BLACK
        p.style = Paint.Style.FILL
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)

        // Corpo do botão elevado
        val bodyH = h - shadowDepth
        p.color = parseHex(bgHex, Color.parseColor("#0284C7"))
        c.drawRect(3f, 3f, w - 3f, bodyH - 2f, p)

        // Borda interna luminosa (topo + laterais)
        p.color = parseHex(borderHex, Color.parseColor("#38BDF8"))
        p.style = Paint.Style.STROKE
        p.strokeWidth = 4f
        c.drawRect(5f, 5f, w - 5f, bodyH - 4f, p)

        drawIconAndTextCentered(
            c, emoji, label,
            cx = w / 2f,
            cy = bodyH / 2f + 1f,
            emojiSize = if (usePixelFont) textSize + 2f else textSize,
            textSize = textSize,
            textFont = if (usePixelFont) pixelFont(context) else retroFont(context),
            textColor = parseHex(textHex, Color.WHITE),
            gap = 8f,
            shadow = true
        )
        return bmp
    }

    fun openChipBitmap(context: Context, label: String, w: Int = 200, h: Int = 56): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false }
        p.color = Color.parseColor("#141026")
        p.style = Paint.Style.FILL
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.color = Color.parseColor("#544985")
        p.style = Paint.Style.STROKE
        p.strokeWidth = 4f
        c.drawRect(2f, 2f, w - 2f, h - 2f, p)

        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context)
            textSize = 31f
            color = Color.parseColor("#FACC15")
            textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, label, w / 2f, h / 2f - (tp.descent() + tp.ascent()) / 2f, tp, 2f, 2f)
        return bmp
    }

    fun streakBadgeBitmap(context: Context, streak: Int, w: Int = 620, h: Int = 66): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false }
        p.color = Color.parseColor("#0B253D")
        p.style = Paint.Style.FILL
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.color = Color.parseColor("#38BDF8")
        p.style = Paint.Style.STROKE
        p.strokeWidth = 5f
        c.drawRect(2.5f, 2.5f, w - 2.5f, h - 2.5f, p)

        val plural = if (streak == 1) "dia seguido" else "dias seguidos"
        drawIconAndTextCentered(
            c, "🔥", "Streak de Água: $streak $plural",
            cx = w / 2f,
            cy = h / 2f,
            emojiSize = 28f,
            textSize = 34f,
            textFont = retroFont(context),
            textColor = Color.parseColor("#E0F2FE"),
            gap = 10f,
            shadow = true
        )
        return bmp
    }

    fun retroBoxTextBitmap(
        context: Context,
        emoji: String,
        text: String,
        textColorHex: String = "#CBD5E1",
        bgHex: String? = null,
        borderHex: String? = null,
        w: Int = 780,
        h: Int = 54,
        textSize: Float = 32f,
        centered: Boolean = true,
        rightText: String? = null,
        rightColorHex: String = "#FACC15"
    ): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false }
        if (bgHex != null) {
            p.color = parseHex(bgHex, Color.parseColor("#141026"))
            p.style = Paint.Style.FILL
            c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        }
        if (borderHex != null) {
            p.color = parseHex(borderHex, Color.parseColor("#4C3D75"))
            p.style = Paint.Style.STROKE
            p.strokeWidth = 4f
            c.drawRect(2f, 2f, w - 2f, h - 2f, p)
        }

        if (centered) {
            drawIconAndTextCentered(
                c, emoji, text,
                cx = w / 2f, cy = h / 2f,
                emojiSize = textSize - 4f, textSize = textSize,
                textFont = retroFont(context),
                textColor = parseHex(textColorHex, Color.WHITE),
                gap = 8f, shadow = true
            )
        } else {
            val fontSizePx = textSize
            val ep = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                typeface = Typeface.DEFAULT; this.textSize = fontSizePx - 4f; color = Color.WHITE; textAlign = Paint.Align.LEFT
            }
            val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                typeface = retroFont(context); this.textSize = fontSizePx; color = parseHex(textColorHex, Color.WHITE); textAlign = Paint.Align.LEFT
            }
            var x = 16f
            val cy = h / 2f
            if (emoji.isNotEmpty()) {
                c.drawText(emoji, x, cy - (ep.descent() + ep.ascent()) / 2f, ep)
                x += ep.measureText(emoji) + 10f
            }
            drawShadowText(c, text, x, cy - (tp.descent() + tp.ascent()) / 2f, tp, 2f, 2f)

            if (!rightText.isNullOrEmpty()) {
                val rp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    typeface = pixelFont(context); this.textSize = 16f; color = parseHex(rightColorHex, Color.parseColor("#FACC15")); textAlign = Paint.Align.RIGHT
                }
                drawShadowText(c, rightText, w - 16f, cy - (rp.descent() + rp.ascent()) / 2f, rp, 2f, 2f)
            }
        }
        return bmp
    }

    fun royalBannerBitmap(context: Context, mainText: String, subText: String, w: Int = 780, h: Int = 128): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false }
        p.color = Color.parseColor("#450A0A")
        p.style = Paint.Style.FILL
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.color = Color.parseColor("#EF4444")
        p.style = Paint.Style.STROKE
        p.strokeWidth = 6f
        c.drawRect(3f, 3f, w - 3f, h - 3f, p)

        val mp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context)
            textSize = 31f
            color = Color.parseColor("#FEF08A")
            textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, mainText, w / 2f, 54f, mp, 4f, 4f)

        val sp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context)
            textSize = 31f
            color = Color.parseColor("#FCA5A5")
            textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, subText, w / 2f, 100f, sp, 2f, 2f)
        return bmp
    }

    fun statBoxBitmap(context: Context, label: String, value: String, valueHex: String, w: Int = 248, h: Int = 104): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false }
        p.color = Color.parseColor("#141026")
        p.style = Paint.Style.FILL
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.color = Color.parseColor("#4C3D75")
        p.style = Paint.Style.STROKE
        p.strokeWidth = 4f
        c.drawRect(2f, 2f, w - 2f, h - 2f, p)

        val lp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context); textSize = 15f; color = Color.parseColor("#A69EC9"); textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, label, w / 2f, 36f, lp, 2f, 2f)

        val vp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context); textSize = 24f; color = parseHex(valueHex, Color.WHITE); textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, value, w / 2f, 78f, vp, 3f, 3f)
        return bmp
    }

    fun progressBarBitmap(context: Context, pct: Int, leftText: String, rightText: String, w: Int = 780, h: Int = 82): Bitmap {
        val safe = min(100, max(0, pct))
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)

        val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 31f; color = Color.parseColor("#E2E8F0"); textAlign = Paint.Align.LEFT
        }
        drawShadowText(c, leftText, 4f, 28f, tp, 2f, 2f)

        val rp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 31f; color = Color.parseColor("#FACC15"); textAlign = Paint.Align.RIGHT
        }
        drawShadowText(c, rightText, w - 4f, 28f, rp, 2f, 2f)

        val p = Paint().apply { isAntiAlias = false }
        p.color = Color.parseColor("#0A0812")
        p.style = Paint.Style.FILL
        c.drawRect(0f, 42f, w.toFloat(), 76f, p)

        p.color = Color.parseColor("#2B2447")
        c.drawRect(4f, 46f, w - 4f, 72f, p)

        if (safe > 0) {
            val fillW = (w - 8f) * (safe / 100f)
            p.color = Color.parseColor("#FACC15")
            c.drawRect(4f, 46f, 4f + fillW, 72f, p)
            p.color = Color.parseColor("#FEF08A")
            c.drawRect(4f, 46f, 4f + fillW, 53f, p)
        }
        return bmp
    }

    fun heroInfoBitmap(context: Context, nameRank: String, meta: String, royalLine: String, w: Int = 580, h: Int = 140): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)

        val np = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context); textSize = 21f; color = Color.parseColor("#FACC15"); textAlign = Paint.Align.LEFT
        }
        drawShadowText(c, nameRank, 2f, 34f, np, 3f, 3f)

        val mp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 33f; color = Color.parseColor("#E2E8F0"); textAlign = Paint.Align.LEFT
        }
        drawShadowText(c, meta, 2f, 78f, mp, 2f, 2f)

        val rp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 30f; color = Color.parseColor("#FEF08A"); textAlign = Paint.Align.LEFT
        }
        drawShadowText(c, royalLine, 2f, 118f, rp, 2f, 2f)
        return bmp
    }

    fun navTileBitmap(context: Context, emoji: String, label: String, w: Int = 124, h: Int = 92): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false }
        p.color = Color.parseColor("#141026")
        p.style = Paint.Style.FILL
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.color = Color.parseColor("#4C3D75")
        p.style = Paint.Style.STROKE
        p.strokeWidth = 4f
        c.drawRect(2f, 2f, w - 2f, h - 2f, p)

        val ep = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.DEFAULT; textSize = 32f; textAlign = Paint.Align.CENTER; color = Color.WHITE
        }
        c.drawText(emoji, w / 2f, 44f, ep)

        val lp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context); textSize = 27f; textAlign = Paint.Align.CENTER; color = Color.parseColor("#E2E8F0")
        }
        drawShadowText(c, label, w / 2f, 76f, lp, 2f, 2f)
        return bmp
    }

    /**
     * Copo de vidro 1:1 com widget-water.html (topo reto aberto, paredes prateadas,
     * onda d'água azul e %/ml com as fontes Press Start 2P & VT323 reais).
     */
    fun drawWaterGlass(context: Context, pctRaw: Int, ml: Int): Bitmap {
        val pct = min(100, max(0, pctRaw))
        val w = 280
        val h = 320
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)

        val l = 28f
        val r = w - 28f
        val t = 12f
        val b = h - 14f
        val cornerR = 32f

        val glassRadii = floatArrayOf(0f, 0f, 0f, 0f, cornerR, cornerR, cornerR, cornerR)
        val outerPath = Path().apply {
            addRoundRect(RectF(l, t, r, b), glassRadii, Path.Direction.CW)
        }
        val innerL = l + 8f
        val innerR = r - 8f
        val innerT = t + 6f
        val innerB = b - 8f
        val innerH = innerB - innerT
        val innerRadii = floatArrayOf(0f, 0f, 0f, 0f, cornerR - 6f, cornerR - 6f, cornerR - 6f, cornerR - 6f)
        val innerPath = Path().apply {
            addRoundRect(RectF(innerL, innerT, innerR, innerB), innerRadii, Path.Direction.CW)
        }

        val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0C1528")
            style = Paint.Style.FILL
        }
        c.drawPath(innerPath, bgPaint)

        c.save()
        c.clipPath(innerPath)
        val effPct = max(4, pct)
        val fillH = innerH * (effPct / 100f)
        val waterTop = innerB - fillH

        val waterPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = when {
                pct == 0 -> Color.parseColor("#64829C")
                pct >= 100 -> Color.parseColor("#0EA5E9")
                else -> Color.parseColor("#0284C7")
            }
            style = Paint.Style.FILL
        }
        c.drawRect(innerL, waterTop, innerR, innerB, waterPaint)

        val wavePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = if (pct == 0) Color.parseColor("#94ADC2") else Color.parseColor("#7DD3FC")
            style = Paint.Style.FILL
        }
        c.drawOval(RectF(innerL - 18f, waterTop - 8f, innerR + 18f, waterTop + 12f), wavePaint)
        c.restore()

        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#CBD5E1")
            style = Paint.Style.STROKE
            strokeWidth = 7f
        }
        c.drawPath(outerPath, borderPaint)

        val rimPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#94A3B8")
            style = Paint.Style.STROKE
            strokeWidth = 3f
        }
        c.drawLine(l, t, r, t, rimPaint)

        val pctPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = pixelFont(context)
            textSize = 42f
            color = Color.WHITE
            textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, "$pct%", w / 2f, h / 2f + 2f, pctPaint, 4f, 4f)

        val mlPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = retroFont(context)
            textSize = 36f
            color = Color.parseColor("#E2E8F0")
            textAlign = Paint.Align.CENTER
        }
        drawShadowText(c, "$ml ml", w / 2f, h / 2f + 42f, mlPaint, 2f, 2f)

        return bmp
    }

    /**
     * Card do Herói pixel-art 32-bit com terreno, moldura, gênero, armadura, espada e aura reais.
     */
    fun drawHeroCard(state: JSONObject?): Bitmap {
        val size = 192
        val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint().apply { isAntiAlias = false; style = Paint.Style.FILL }

        val custom = state?.optJSONObject("custom")
        val level = state?.optInt("level", 1) ?: 1
        val streak = state?.optInt("streakWeeks", 0) ?: 0
        val gender = custom?.optString("gender", "male") ?: "male"
        val terrain = custom?.optString("terrain", "academia") ?: "academia"
        val frame = custom?.optString("frame", "padrao") ?: "padrao"
        val skin = parseHex(custom?.optString("skin"), Color.parseColor("#f2c29b"))
        val hair = parseHex(custom?.optString("hair"), Color.parseColor("#6b3a1e"))
        val outfit = parseHex(custom?.optString("outfit"), Color.parseColor("#3b82f6"))

        val (skyTop, skyMid, groundTop, groundBot) = when (terrain) {
            "floresta" -> arrayOf("#0f2a1e", "#1b4332", "#15803d", "#14532d")
            "vulcao" -> arrayOf("#2b0d0d", "#5c1a1a", "#7f1d1d", "#1f2937")
            "deserto" -> arrayOf("#451a03", "#92400e", "#d97706", "#b45309")
            "neve" -> arrayOf("#1e3a5f", "#3b82f6", "#e2e8f0", "#94a3b8")
            "praia" -> arrayOf("#0284c7", "#38bdf8", "#fde68a", "#0369a1")
            "castelo" -> arrayOf("#1e1b4b", "#312e81", "#475569", "#1e293b")
            "cosmos" -> arrayOf("#090418", "#1e1042", "#4c1d95", "#0f172a")
            "pantano" -> arrayOf("#14261c", "#1e3a2f", "#3f6212", "#1a2e05")
            else -> arrayOf("#17132a", "#241d42", "#15803d", "#1e293b")
        }

        val frameCol = when (frame) {
            "ouro", "lenda" -> "#facc15"
            "bronze" -> "#d97706"
            "prata" -> "#cbd5e1"
            "esmeralda" -> "#34d399"
            "fogo" -> "#f97316"
            "gelo" -> "#38bdf8"
            "sombra" -> "#a855f7"
            "royal" -> "#ef4444"
            else -> "#5c548a"
        }

        val armorMain = when {
            level >= 25 -> Color.parseColor("#dc2626")
            level >= 15 -> Color.parseColor("#10b981")
            level >= 8 -> Color.parseColor("#f59e0b")
            level >= 4 -> Color.parseColor("#64748b")
            else -> outfit
        }
        val armorTrim = if (level >= 8) Color.parseColor("#fde047") else Color.parseColor("#cbd5e1")

        val u = 8f
        fun px(x: Int, y: Int, w: Int = 1, h: Int = 1, col: Int) {
            p.color = col
            c.drawRect(x * u, y * u, (x + w) * u, (y + h) * u, p)
        }

        px(0, 0, 24, 10, Color.parseColor(skyTop))
        px(0, 10, 24, 5, Color.parseColor(skyMid))
        px(3, 2, 1, 1, Color.parseColor("#fef08a"))
        px(19, 3, 1, 1, Color.parseColor("#e0e7ff"))
        px(15, 1, 1, 1, Color.parseColor("#93c5fd"))
        px(20, 2, 2, 2, Color.parseColor("#fde047"))
        px(0, 15, 24, 2, Color.parseColor(groundTop))
        px(0, 17, 24, 7, Color.parseColor(groundBot))

        if (streak >= 1) {
            px(6, 4, 12, 16, Color.argb(48, 250, 204, 21))
        }

        val dy = if (((System.currentTimeMillis() / 1500L) % 2L) == 0L) 0 else -1

        px(8, 20, 8, 1, Color.argb(120, 0, 0, 0))
        px(7, 11 + dy, 10, 6, outfit)

        px(4, 6 + dy, 2, 7, Color.parseColor("#e2e8f0"))
        px(4, 5 + dy, 2, 1, Color.parseColor("#ffffff"))
        px(3, 13 + dy, 4, 1, Color.parseColor("#facc15"))
        px(4, 14 + dy, 2, 2, Color.parseColor("#92400e"))

        px(8, 11 + dy, 8, 6, armorMain)
        px(8, 11 + dy, 8, 1, armorTrim)
        px(11, 12 + dy, 2, 4, armorTrim)

        px(16, 11 + dy, 4, 6, Color.parseColor("#9a3412"))
        px(17, 12 + dy, 2, 4, Color.parseColor("#f59e0b"))
        px(16, 11 + dy, 4, 1, Color.parseColor("#fde047"))
        px(16, 16 + dy, 4, 1, Color.parseColor("#fde047"))

        px(9, 17 + dy, 2, 3, Color.parseColor("#1e293b"))
        px(13, 17 + dy, 2, 3, Color.parseColor("#1e293b"))
        px(8, 19 + dy, 3, 1, Color.parseColor("#475569"))
        px(13, 19 + dy, 3, 1, Color.parseColor("#475569"))

        px(8, 5 + dy, 8, 6, skin)
        px(10, 7 + dy, 1, 2, Color.parseColor("#0f172a"))
        px(14, 7 + dy, 1, 2, Color.parseColor("#0f172a"))
        px(10, 7 + dy, 1, 1, Color.parseColor("#ffffff"))
        px(14, 7 + dy, 1, 1, Color.parseColor("#ffffff"))

        px(7, 3 + dy, 10, 3, hair)
        px(7, 5 + dy, 2, 2, hair)
        px(15, 5 + dy, 2, 2, hair)
        if (gender == "female") {
            px(6, 6 + dy, 2, 6, hair)
            px(16, 6 + dy, 2, 6, hair)
        }

        val stroke = Paint().apply {
            color = Color.parseColor(frameCol)
            style = Paint.Style.STROKE
            strokeWidth = 8f
            isAntiAlias = false
        }
        c.drawRect(4f, 4f, size - 4f, size - 4f, stroke)

        return bmp
    }
}
