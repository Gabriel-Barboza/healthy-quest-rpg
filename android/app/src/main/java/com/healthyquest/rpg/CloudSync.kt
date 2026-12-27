package com.healthyquest.rpg

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt

data class WorkoutOption(
    val id: String,
    val icon: String,
    val name: String,
    val shortName: String,
    val xpPerMin: Double,
    val statKey: String
)

data class ComboEntry(val typeIdx: Int, val minutes: Int)

data class SessionPreview(
    val xp: Int,
    val gold: Int,
    val energy: Int,
    val totalMinutes: Int,
    val comboPct: Int,
    val count: Int
)

data class RoyalSummary(
    val daysLeft: Int,
    val totalWeeks: Int,
    val currentWeek: Int,
    val startWeight: Double,
    val currentWeight: Double,
    val targetWeight: Double,
    val actualLoss: Double,
    val progressPct: Int,
    val thisWeekTarget: Double,
    val bossBarrierPct: Int,
    val deadlineDate: String
)

object CloudSync {
    private const val PREFS = "hq_prefs"
    private const val KEY_CODE = "cloud_code"
    private const val KEY_CACHE = "cloud_state_json"
    private const val KEY_DRAFT_TYPE = "wrk_draft_type"
    private const val KEY_DRAFT_MIN = "wrk_draft_min"
    private const val KEY_DRAFT_COMBO = "wrk_draft_combo"
    private const val BASE_URL = "https://healthy-quest-rpg.vercel.app/api/cloud-save"

    val WORKOUT_OPTIONS = listOf(
        WorkoutOption("musculacao", "🏋️", "Musculação", "Musc", 1.35, "str"),
        WorkoutOption("cardio", "🏃", "Cardio", "Cardio", 1.25, "end"),
        WorkoutOption("hiit", "🔥", "HIIT", "HIIT", 1.50, "agi"),
        WorkoutOption("casa", "🏠", "Em Casa", "Casa", 1.15, "vit"),
        WorkoutOption("caminhada", "🚶", "Caminhada", "Caminh", 0.95, "vit"),
        WorkoutOption("esporte", "⚽", "Esporte", "Esporte", 1.30, "agi")
    )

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

    fun saveLocalStateFromWebView(context: Context, rawJson: String) {
        try {
            val st = JSONObject(rawJson)
            saveCache(context, st)
            val c = st.optString("cloudCode", "").trim().lowercase().replace(Regex("[^a-z0-9_-]"), "").take(36)
            if (c.length >= 4) saveCode(context, c)
        } catch (_: Exception) {}
    }

    fun todayKey(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    private fun dateKeyOffset(daysOffset: Int): String {
        val cal = Calendar.getInstance()
        cal.add(Calendar.DAY_OF_YEAR, daysOffset)
        return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(cal.time)
    }

    fun getWaterStreak(state: JSONObject?): Int {
        val arr = state?.optJSONArray("waterGoalDays") ?: return 0
        val set = HashSet<String>()
        for (i in 0 until arr.length()) set.add(arr.optString(i))
        val today = todayKey()
        var offset = if (set.contains(today)) 0 else -1
        var streak = 0
        while (set.contains(dateKeyOffset(offset))) {
            streak++
            offset--
            if (streak > 999) break
        }
        return streak
    }

    fun xpNeededForLevel(level: Int): Int {
        return (100.0 * (1.14).pow(max(0, level - 1))).roundToInt()
    }

    fun calcDaysLeft(deadlineStr: String?): Int? {
        if (deadlineStr.isNullOrBlank()) return null
        return try {
            val fmt = SimpleDateFormat("yyyy-MM-dd", Locale.US)
            val end = fmt.parse(deadlineStr) ?: return null
            val diff = end.time + 86399000L - System.currentTimeMillis()
            max(0, ceil(diff / 86400000.0).toInt())
        } catch (_: Exception) {
            null
        }
    }

    fun calcRoyalSummary(state: JSONObject?): RoyalSummary? {
        val p = state?.optJSONObject("persona") ?: return null
        if (!p.optBoolean("active", false)) return null
        val startW = p.optDouble("startWeight", 90.0)
        val curW = p.optDouble("currentWeight", startW)
        val goalLoss = max(0.5, p.optDouble("goalLossKg", 6.0))
        val targetW = max(35.0, startW - goalLoss)
        val actualLoss = max(0.0, startW - curW)
        val pct = min(100, max(0, ((actualLoss / goalLoss) * 100.0).roundToInt()))
        val deadline = p.optString("deadlineDate", "")
        val daysLeft = calcDaysLeft(deadline) ?: 66
        val totalDays = max(7, p.optInt("totalDays", 66))
        val totalWeeks = max(1, ceil(totalDays / 7.0).toInt())
        val elapsedDays = max(0, totalDays - daysLeft)
        val currentWeek = min(totalWeeks, max(1, (elapsedDays / 7) + 1))
        val thisWeekTarget = max(0.2, (goalLoss / totalWeeks))
        val bossBarrier = max(0, 100 - pct)
        return RoyalSummary(
            daysLeft = daysLeft,
            totalWeeks = totalWeeks,
            currentWeek = currentWeek,
            startWeight = startW,
            currentWeight = curW,
            targetWeight = targetW,
            actualLoss = actualLoss,
            progressPct = pct,
            thisWeekTarget = thisWeekTarget,
            bossBarrierPct = bossBarrier,
            deadlineDate = deadline
        )
    }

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

    private fun resetDailyIfNeeded(state: JSONObject, today: String) {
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
    }

    fun addWaterAndSync(context: Context, deltaMl: Int): JSONObject {
        val state = fetchState(context) ?: getCachedState(context) ?: JSONObject()
        val today = todayKey()
        resetDailyIfNeeded(state, today)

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

        saveCache(context, state)
        pushState(context, state)
        return state
    }

    // ===== DRAFT DO WIDGET DE TREINO & COMBO =====
    fun getDraftTypeIdx(context: Context): Int {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(KEY_DRAFT_TYPE, 0)
        return ((raw % WORKOUT_OPTIONS.size) + WORKOUT_OPTIONS.size) % WORKOUT_OPTIONS.size
    }

    fun cycleDraftType(context: Context, delta: Int) {
        val next = ((getDraftTypeIdx(context) + delta) % WORKOUT_OPTIONS.size + WORKOUT_OPTIONS.size) % WORKOUT_OPTIONS.size
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putInt(KEY_DRAFT_TYPE, next).apply()
    }

    fun getDraftMinutes(context: Context): Int {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(KEY_DRAFT_MIN, 30)
    }

    fun adjustDraftMinutes(context: Context, delta: Int) {
        val next = min(120, max(15, getDraftMinutes(context) + delta))
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putInt(KEY_DRAFT_MIN, next).apply()
    }

    fun getDraftCombo(context: Context): List<ComboEntry> {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_DRAFT_COMBO, "[]") ?: "[]"
        val out = mutableListOf<ComboEntry>()
        try {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                out.add(ComboEntry(o.optInt("t", 0), o.optInt("m", 30)))
            }
        } catch (_: Exception) {}
        return out
    }

    fun addCurrentToCombo(context: Context) {
        val list = getDraftCombo(context).toMutableList()
        if (list.size >= 5) return
        list.add(ComboEntry(getDraftTypeIdx(context), getDraftMinutes(context)))
        val arr = JSONArray()
        for (e in list) arr.put(JSONObject().apply { put("t", e.typeIdx); put("m", e.minutes) })
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_DRAFT_COMBO, arr.toString()).apply()
    }

    fun clearDraftCombo(context: Context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_DRAFT_COMBO, "[]").apply()
    }

    fun calcSessionPreview(entries: List<ComboEntry>, streakWeeks: Int): SessionPreview {
        val safe = if (entries.isEmpty()) listOf(ComboEntry(0, 30)) else entries
        val streakMult = 1.0 + min(0.5, streakWeeks * 0.05)
        var rawXp = 0.0
        var totalMin = 0
        for (e in safe) {
            val opt = WORKOUT_OPTIONS[e.typeIdx.coerceIn(0, WORKOUT_OPTIONS.lastIndex)]
            rawXp += e.minutes * opt.xpPerMin
            totalMin += e.minutes
        }
        val comboPct = if (safe.size >= 2) min(25, (safe.size - 1) * 10) else 0
        val xp = max(12, (rawXp * (1.0 + comboPct / 100.0) * streakMult).roundToInt())
        val gold = max(6, (xp * 0.45).roundToInt())
        val energy = min(4, max(1, (totalMin / 20) + (if (safe.size >= 2) 1 else 0)))
        return SessionPreview(xp, gold, energy, totalMin, comboPct, safe.size)
    }

    fun hasTrainedToday(state: JSONObject?): Boolean {
        val today = todayKey()
        val workouts = state?.optJSONArray("workouts") ?: return false
        for (i in 0 until min(6, workouts.length())) {
            if (workouts.optJSONObject(i)?.optString("date") == today) return true
        }
        return false
    }

    fun logWorkoutSessionAndSync(context: Context): JSONObject {
        val state = fetchState(context) ?: getCachedState(context) ?: JSONObject()
        val today = todayKey()
        resetDailyIfNeeded(state, today)
        if (hasTrainedToday(state)) return state

        val draftCombo = getDraftCombo(context)
        val entries = if (draftCombo.isNotEmpty()) draftCombo else listOf(ComboEntry(getDraftTypeIdx(context), getDraftMinutes(context)))
        val streakWeeks = state.optInt("streakWeeks", 0)
        val prev = calcSessionPreview(entries, streakWeeks)

        val isCombo = entries.size >= 2
        val firstOpt = WORKOUT_OPTIONS[entries[0].typeIdx.coerceIn(0, WORKOUT_OPTIONS.lastIndex)]
        val name = if (isCombo) {
            val names = entries.joinToString(" + ") { WORKOUT_OPTIONS[it.typeIdx.coerceIn(0, WORKOUT_OPTIONS.lastIndex)].shortName }
            "Combo (${entries.size}x): $names"
        } else {
            firstOpt.name
        }
        val icon = if (isCombo) "🔥" else firstOpt.icon

        var xp = state.optInt("xp", 0) + prev.xp
        var lv = max(1, state.optInt("level", 1))
        val stats = state.optJSONObject("stats") ?: JSONObject().apply {
            put("str", 5); put("end", 5); put("vit", 5); put("agi", 5)
        }
        for (e in entries) {
            val opt = WORKOUT_OPTIONS[e.typeIdx.coerceIn(0, WORKOUT_OPTIONS.lastIndex)]
            val gain = max(1, e.minutes / 25)
            stats.put(opt.statKey, stats.optInt(opt.statKey, 5) + gain)
        }
        while (xp >= xpNeededForLevel(lv)) {
            xp -= xpNeededForLevel(lv)
            lv += 1
            stats.put("str", stats.optInt("str", 5) + 1)
            stats.put("end", stats.optInt("end", 5) + 1)
            stats.put("vit", stats.optInt("vit", 5) + 1)
            stats.put("agi", stats.optInt("agi", 5) + 1)
        }
        state.put("xp", xp)
        state.put("level", lv)
        state.put("stats", stats)
        state.put("gold", state.optInt("gold", 0) + prev.gold)
        state.put("energy", min(4, state.optInt("energy", 2) + prev.energy))
        if (isCombo) state.put("combosCompleted", state.optInt("combosCompleted", 0) + 1)
        state.put("lastWorkoutTs", System.currentTimeMillis())

        val dq = state.optJSONObject("dailyQuests") ?: JSONObject()
        dq.put("workout", true)
        state.put("dailyQuests", dq)

        val oldList = state.optJSONArray("workouts") ?: JSONArray()
        val newList = JSONArray()
        newList.put(JSONObject().apply {
            put("id", System.currentTimeMillis())
            put("date", today)
            put("typeId", firstOpt.id)
            put("name", name)
            put("icon", icon)
            put("minutes", prev.totalMinutes)
            put("xp", prev.xp)
            put("note", "Via Widget Android")
        })
        for (i in 0 until min(90, oldList.length())) newList.put(oldList.get(i))
        state.put("workouts", newList)

        clearDraftCombo(context)
        saveCache(context, state)
        pushState(context, state)
        return state
    }
}
