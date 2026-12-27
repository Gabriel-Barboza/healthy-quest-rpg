package com.healthyquest.rpg

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

object CloudSync {
    private const val PREFS = "hq_prefs"
    private const val KEY_CODE = "cloud_code"
    private const val KEY_CACHE = "cloud_state_json"
    private const val BASE_URL = "https://healthy-quest-rpg.vercel.app/api/cloud-save"

    fun saveCode(context: Context, code: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putString(KEY_CODE, code).apply()
    }

    fun getCode(context: Context): String {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(KEY_CODE, "") ?: ""
    }

    fun getCachedState(context: Context): JSONObject? {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(KEY_CACHE, null) ?: return null
        return try { JSONObject(raw) } catch (_: Exception) { null }
    }

    private fun saveCache(context: Context, state: JSONObject) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putString(KEY_CACHE, state.toString()).apply()
    }

    fun todayKey(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    fun fetchState(context: Context): JSONObject? {
        val code = getCode(context)
        if (code.length < 4) return getCachedState(context)
        return try {
            val url = URL("$BASE_URL?code=${URLEncoder.encode(code, "UTF-8")}")
            val conn = (url.openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 6000
                readTimeout = 6000
            }
            if (conn.responseCode == 200) {
                val body = conn.inputStream.bufferedReader().use { it.readText() }
                val root = JSONObject(body)
                val st = root.optJSONObject("state")
                if (st != null) {
                    saveCache(context, st)
                    return st
                }
            }
            getCachedState(context)
        } catch (_: Exception) {
            getCachedState(context)
        }
    }

    fun pushState(context: Context, state: JSONObject): Boolean {
        val code = getCode(context)
        if (code.length < 4) return false
        return try {
            state.put("_savedAt", System.currentTimeMillis())
            state.put("cloudCode", code)
            saveCache(context, state)
            val payload = JSONObject().apply {
                put("code", code)
                put("state", state)
            }
            val conn = (URL(BASE_URL).openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                doOutput = true
                connectTimeout = 6000
                readTimeout = 6000
                setRequestProperty("Content-Type", "application/json")
            }
            OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { it.write(payload.toString()) }
            conn.responseCode in 200..299
        } catch (_: Exception) {
            false
        }
    }

    fun addWaterAndSync(context: Context, deltaMl: Int): JSONObject? {
        val state = fetchState(context) ?: return null
        val today = todayKey()
        if (state.optString("lastActiveDate") != today) {
            state.put("waterTodayMl", 0)
            state.put("waterMilestonesClaimed", JSONArray())
            state.put("stagesPlayedToday", 0)
            state.put("recipesMadeToday", JSONArray())
            state.put("dailyQuests", JSONObject().apply {
                put("workout", false); put("water", false); put("recipe", false); put("battle", false)
            })
            state.put("lastActiveDate", today)
        }
        val curMl = state.optInt("waterTodayMl", 0)
        val goalMl = max(500, state.optInt("waterGoalMl", 2000))
        val nextMl = min(6000, max(0, curMl + deltaMl))
        state.put("waterTodayMl", nextMl)
        state.put("lastWaterTs", System.currentTimeMillis())

        val pctNow = ((nextMl.toDouble() / goalMl) * 100.0).roundToInt()
        val claimed = state.optJSONArray("waterMilestonesClaimed") ?: JSONArray()
        val claimedSet = mutableSetOf<Int>()
        for (i in 0 until claimed.length()) claimedSet.add(claimed.optInt(i))

        val milestones = listOf(
            intArrayOf(25, 8, 3, 0, 0),
            intArrayOf(50, 10, 4, 1, 0),
            intArrayOf(75, 12, 5, 0, 1),
            intArrayOf(100, 20, 10, 1, 1)
        )
        for (m in milestones) {
            if (pctNow >= m[0] && !claimedSet.contains(m[0])) {
                claimed.put(m[0])
                state.put("xp", state.optInt("xp", 0) + m[1])
                state.put("gold", state.optInt("gold", 0) + m[2])
                state.put("potions", state.optInt("potions", 1) + m[3])
                state.put("energy", min(4, state.optInt("energy", 2) + m[4]))
            }
        }
        state.put("waterMilestonesClaimed", claimed)

        if (nextMl >= goalMl) {
            val days = state.optJSONArray("waterGoalDays") ?: JSONArray()
            var hasToday = false
            for (i in 0 until days.length()) if (days.optString(i) == today) hasToday = true
            if (!hasToday) days.put(today)
            state.put("waterGoalDays", days)
            val dq = state.optJSONObject("dailyQuests") ?: JSONObject()
            dq.put("water", true)
            state.put("dailyQuests", dq)
        }

        pushState(context, state)
        return state
    }

    fun calcDaysLeft(deadlineStr: String?): Int? {
        if (deadlineStr.isNullOrBlank()) return null
        return try {
            val fmt = SimpleDateFormat("yyyy-MM-dd", Locale.US)
            val end = fmt.parse(deadlineStr) ?: return null
            val diff = end.time + 86399000L - System.currentTimeMillis()
            max(0, kotlin.math.ceil(diff / 86400000.0).toInt())
        } catch (_: Exception) {
            null
        }
    }
}
