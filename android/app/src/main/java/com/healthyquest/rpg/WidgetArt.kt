package com.healthyquest.rpg

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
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

        // Fundo cenário dark-fantasy pixelado (24x24 grid * 8px)
        val u = 8f
        fun px(x: Int, y: Int, w: Int = 1, h: Int = 1, col: Int) {
            p.color = col
            c.drawRect(x * u, y * u, (x + w) * u, (y + h) * u, p)
        }

        // Céu noturno + estrelas + chão
        px(0, 0, 24, 15, Color.parseColor("#17132a"))
        px(0, 10, 24, 5, Color.parseColor("#241d42"))
        px(3, 2, 1, 1, Color.parseColor("#fef08a"))
        px(19, 3, 1, 1, Color.parseColor("#e0e7ff"))
        px(15, 1, 1, 1, Color.parseColor("#93c5fd"))
        px(20, 2, 2, 2, Color.parseColor("#fde047")) // lua
        // Chão de grama/pedra
        px(0, 15, 24, 2, Color.parseColor("#15803d"))
        px(0, 17, 24, 7, Color.parseColor("#1e293b"))
        px(2, 18, 4, 1, Color.parseColor("#334155"))
        px(14, 19, 5, 1, Color.parseColor("#334155"))

        // Aura dourada se tiver streak >= 1
        if (streak >= 1) {
            px(6, 4, 12, 16, Color.argb(45, 250, 204, 21))
        }

        // Pequeno pulo alternado entre updates
        val dy = if (((System.currentTimeMillis() / 1500L) % 2L) == 0L) 0 else -1

        // Sombra no chão
        px(8, 20, 8, 1, Color.argb(120, 0, 0, 0))

        // Capa
        px(7, 11 + dy, 10, 6, outfit)

        // Espada na mão esquerda
        px(4, 6 + dy, 2, 7, Color.parseColor("#e2e8f0"))
        px(4, 5 + dy, 2, 1, Color.parseColor("#ffffff"))
        px(3, 13 + dy, 4, 1, Color.parseColor("#facc15"))
        px(4, 14 + dy, 2, 2, Color.parseColor("#92400e"))

        // Corpo / Armadura
        px(8, 11 + dy, 8, 6, armorMain)
        px(8, 11 + dy, 8, 1, armorTrim)
        px(11, 12 + dy, 2, 4, armorTrim)

        // Escudo na mão direita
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
        // Olhos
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

        // Borda pixel dourada
        val stroke = Paint().apply {
            color = Color.parseColor("#facc15")
            style = Paint.Style.STROKE
            strokeWidth = 6f
            isAntiAlias = false
        }
        c.drawRect(3f, 3f, size - 3f, size - 3f, stroke)

        return bmp
    }

    /**
     * Desenha o copo grande de água que vai enchendo visualmente até 100%, com onda e %/ml.
     */
    fun drawWaterGlass(pctRaw: Int, ml: Int): Bitmap {
        val pct = min(100, max(0, pctRaw))
        val w = 220
        val h = 230
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)

        val padX = 28f
        val topY = 12f
        val botY = h - 14f
        val innerL = padX + 8f
        val innerR = w - padX - 8f
        val innerT = topY + 8f
        val innerB = botY - 8f
        val innerH = innerB - innerT

        // Fundo do copo
        val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0b172a")
            style = Paint.Style.FILL
        }
        val glassRect = RectF(padX, topY, w - padX, botY)
        c.drawRoundRect(glassRect, 22f, 22f, bgPaint)

        // Água preenchendo de baixo para cima
        if (pct > 0) {
            val fillH = innerH * (pct / 100f)
            val waterTop = innerB - fillH

            val waterPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = if (pct >= 100) Color.parseColor("#0ea5e9") else Color.parseColor("#0284c7")
                style = Paint.Style.FILL
            }
            c.drawRoundRect(RectF(innerL, waterTop, innerR, innerB), 14f, 14f, waterPaint)

            // Brilho / onda no topo da água
            val wavePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#7dd3fc")
                style = Paint.Style.FILL
            }
            c.drawRect(innerL + 4f, waterTop, innerR - 4f, min(innerB, waterTop + 9f), wavePaint)

            // Bolhinhas
            val bubblePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(110, 224, 242, 254)
                style = Paint.Style.FILL
            }
            if (fillH > 35f) {
                c.drawCircle(innerL + 26f, innerB - 24f, 6f, bubblePaint)
                c.drawCircle(innerR - 30f, waterTop + 26f, 4.5f, bubblePaint)
            }
        }

        // Marcações 25% / 50% / 75%
        val tickPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.argb(120, 148, 163, 184)
            strokeWidth = 3f
        }
        for (mark in listOf(0.25f, 0.50f, 0.75f)) {
            val y = innerB - innerH * mark
            c.drawLine(innerR - 22f, y, innerR - 4f, y, tickPaint)
        }

        // Borda do copo
        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = if (pct >= 100) Color.parseColor("#4ade80") else Color.parseColor("#38bdf8")
            style = Paint.Style.STROKE
            strokeWidth = 7f
        }
        c.drawRoundRect(glassRect, 22f, 22f, borderPaint)

        // Texto central (% e ml)
        val pctPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            textSize = 46f
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
            setShadowLayer(6f, 0f, 3f, Color.BLACK)
        }
        val mlPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#e0f2fe")
            textSize = 26f
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
            setShadowLayer(4f, 0f, 2f, Color.BLACK)
        }
        c.drawText("$pct%", w / 2f, h / 2f + 4f, pctPaint)
        c.drawText("$ml ml", w / 2f, h / 2f + 38f, mlPaint)

        return bmp
    }
}
