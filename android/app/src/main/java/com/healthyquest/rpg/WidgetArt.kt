package com.healthyquest.rpg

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

    private fun parseHex(hex: String?, fallback: Int): Int {
        if (hex.isNullOrBlank()) return fallback
        return try { Color.parseColor(hex) } catch (_: Exception) { fallback }
    }

    /**
     * Desenha o Herói em pixel-art 32-bit no cenário com as cores/gênero/armadura do jogador.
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
        val skin = parseHex(custom?.optString("skin"), Color.parseColor("#f2c29b"))
        val hair = parseHex(custom?.optString("hair"), Color.parseColor("#6b3a1e"))
        val outfit = parseHex(custom?.optString("outfit"), Color.parseColor("#3b82f6"))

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

        // Fundo cenário dark-fantasy pixelado
        px(0, 0, 24, 15, Color.parseColor("#17132a"))
        px(0, 10, 24, 5, Color.parseColor("#241d42"))
        px(3, 2, 1, 1, Color.parseColor("#fef08a"))
        px(19, 3, 1, 1, Color.parseColor("#e0e7ff"))
        px(15, 1, 1, 1, Color.parseColor("#93c5fd"))
        px(20, 2, 2, 2, Color.parseColor("#fde047"))
        px(0, 15, 24, 2, Color.parseColor("#15803d"))
        px(0, 17, 24, 7, Color.parseColor("#1e293b"))
        px(2, 18, 4, 1, Color.parseColor("#334155"))
        px(14, 19, 5, 1, Color.parseColor("#334155"))

        if (streak >= 1) {
            px(6, 4, 12, 16, Color.argb(45, 250, 204, 21))
        }

        val dy = if (((System.currentTimeMillis() / 1500L) % 2L) == 0L) 0 else -1

        px(8, 20, 8, 1, Color.argb(120, 0, 0, 0))
        px(7, 11 + dy, 10, 6, outfit)

        // Espada na esquerda
        px(4, 6 + dy, 2, 7, Color.parseColor("#e2e8f0"))
        px(4, 5 + dy, 2, 1, Color.parseColor("#ffffff"))
        px(3, 13 + dy, 4, 1, Color.parseColor("#facc15"))
        px(4, 14 + dy, 2, 2, Color.parseColor("#92400e"))

        // Corpo / Armadura
        px(8, 11 + dy, 8, 6, armorMain)
        px(8, 11 + dy, 8, 1, armorTrim)
        px(11, 12 + dy, 2, 4, armorTrim)

        // Escudo na direita
        px(16, 11 + dy, 4, 6, Color.parseColor("#9a3412"))
        px(17, 12 + dy, 2, 4, Color.parseColor("#f59e0b"))
        px(16, 11 + dy, 4, 1, Color.parseColor("#fde047"))
        px(16, 16 + dy, 4, 1, Color.parseColor("#fde047"))

        // Pernas e botas
        px(9, 17 + dy, 2, 3, Color.parseColor("#1e293b"))
        px(13, 17 + dy, 2, 3, Color.parseColor("#1e293b"))
        px(8, 19 + dy, 3, 1, Color.parseColor("#475569"))
        px(13, 19 + dy, 3, 1, Color.parseColor("#475569"))

        // Cabeça + rosto
        px(8, 5 + dy, 8, 6, skin)
        px(10, 7 + dy, 1, 2, Color.parseColor("#0f172a"))
        px(14, 7 + dy, 1, 2, Color.parseColor("#0f172a"))
        px(10, 7 + dy, 1, 1, Color.parseColor("#ffffff"))
        px(14, 7 + dy, 1, 1, Color.parseColor("#ffffff"))

        // Cabelo
        px(7, 3 + dy, 10, 3, hair)
        px(7, 5 + dy, 2, 2, hair)
        px(15, 5 + dy, 2, 2, hair)
        if (gender == "female") {
            px(6, 6 + dy, 2, 6, hair)
            px(16, 6 + dy, 2, 6, hair)
        }

        // Borda pixel reta dourada
        val stroke = Paint().apply {
            color = Color.parseColor("#544985")
            style = Paint.Style.STROKE
            strokeWidth = 6f
            isAntiAlias = false
        }
        c.drawRect(3f, 3f, size - 3f, size - 3f, stroke)

        return bmp
    }

    /**
     * Desenha o copo de vidro 1:1 com o planejamento (topo reto aberto, paredes prateadas,
     * fundo levemente arredondado, onda d'água azul e %/ml centralizado).
     */
    fun drawWaterGlass(pctRaw: Int, ml: Int): Bitmap {
        val pct = min(100, max(0, pctRaw))
        val w = 260
        val h = 300
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)

        val l = 28f
        val r = w - 28f
        val t = 12f
        val b = h - 14f
        val cornerR = 30f

        // Forma do copo: topo reto (0px), base arredondada (30px)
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

        // Fundo interno azul-marinho escuro
        val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0c1528")
            style = Paint.Style.FILL
        }
        c.drawPath(innerPath, bgPaint)

        // Água preenchendo (clipada dentro do copo)
        c.save()
        c.clipPath(innerPath)

        // Base sutil de onda mesmo em 0% (exatamente como no widget web)
        val effPct = max(4, pct)
        val fillH = innerH * (effPct / 100f)
        val waterTop = innerB - fillH

        val waterPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = when {
                pct == 0 -> Color.parseColor("#64829c")
                pct >= 100 -> Color.parseColor("#0ea5e9")
                else -> Color.parseColor("#0284c7")
            }
            style = Paint.Style.FILL
        }
        c.drawRect(innerL, waterTop, innerR, innerB, waterPaint)

        // Onda clara no topo da água
        val wavePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = if (pct == 0) Color.parseColor("#94adc2") else Color.parseColor("#7dd3fc")
            style = Paint.Style.FILL
        }
        c.drawOval(RectF(innerL - 18f, waterTop - 7f, innerR + 18f, waterTop + 11f), wavePaint)

        c.restore()

        // Borda prateada de vidro (paredes laterais + base arredondada + borda superior fina)
        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#cbd5e1")
            style = Paint.Style.STROKE
            strokeWidth = 7f
        }
        c.drawPath(outerPath, borderPaint)

        // Linha superior mais fina (boca aberta do copo)
        val rimPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#94a3b8")
            style = Paint.Style.STROKE
            strokeWidth = 3f
        }
        c.drawLine(l, t, r, t, rimPaint)

        // Textos centrais chunky pixel-style
        val pctPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            textSize = 54f
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
            setShadowLayer(4f, 3f, 4f, Color.BLACK)
        }
        val mlPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#e2e8f0")
            textSize = 28f
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
            setShadowLayer(3f, 2f, 3f, Color.BLACK)
        }
        c.drawText("$pct%", w / 2f, h / 2f + 2f, pctPaint)
        c.drawText("$ml ml", w / 2f, h / 2f + 38f, mlPaint)

        return bmp
    }
}
