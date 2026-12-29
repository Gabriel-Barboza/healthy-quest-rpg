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
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

data class WorkoutOption(
    val id: String,
    val icon: String,
    val name: String,
    val shortName: String,
    val xpPerMin: Double,
    val primaryStat: String,
    val secondaryStat: String
)

data class ComboEntry(val typeIdx: Int, val minutes: Int)

data class SingleWorkoutReward(
    val opt: WorkoutOption,
    val minutes: Int,
    val xp: Int,
    val gold: Int,
    val energy: Int,
    val stats: Map<String, Int>
)

data class SessionPreview(
    val xp: Int,
    val gold: Int,
    val energy: Int,
    val totalMinutes: Int,
    val comboPct: Int,
    val count: Int,
    val rewards: List<SingleWorkoutReward>,
    val stats: Map<String, Int>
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
    val deadlineDate: String,
    val groupName: String? = null,
    val groupMembers: Int = 0,
    val groupBarrierPct: Int = 100
)

data class HeroTierInfo(val minLevel: Int, val rank: String, val spriteTier: Int)

object CloudSync {
    private const val PREFS = "hq_prefs"
    private const val KEY_CODE = "cloud_code"
    private const val KEY_CACHE = "cloud_state_json"
    private const val KEY_DRAFT_TYPE = "wrk_draft_type"
    private const val KEY_DRAFT_MIN = "wrk_draft_min"
    private const val KEY_DRAFT_COMBO = "wrk_draft_combo"
    private const val KEY_HERO_JUMP_TS = "hero_jump_ts"
    private const val KEY_WIDGET_GROUP_IDX = "widget_group_idx"
    private const val KEY_GROUP_CACHE_PREFIX = "group_cache_"
    private const val BASE_URL = "https://healthy-quest-rpg.vercel.app/api/cloud-save"
    private const val GROUP_URL = "https://healthy-quest-rpg.vercel.app/api/royal-group"

    // 1:1 com WORKOUT_TYPES em src/data.js
    val WORKOUT_OPTIONS = listOf(
        WorkoutOption("musculacao", "workouts", "Musculação", "Musculação", 1.8, "str", "vit"),
        WorkoutOption("cardio", "run", "Cardio / Corrida", "Cardio", 1.7, "end", "agi"),
        WorkoutOption("casa", "home", "Treino em Casa", "Treino", 1.5, "vit", "str"),
        WorkoutOption("hiit", "streak", "HIIT / Intenso", "HIIT", 2.0, "agi", "end"),
        WorkoutOption("caminhada", "walk", "Caminhada", "Caminhada", 1.1, "end", "vit"),
        WorkoutOption("alongamento", "stretch", "Alongamento / Yoga", "Alongamento", 1.0, "vit", "agi")
    )

    // 1:1 com HERO_TIERS em src/data.js
    val HERO_TIERS = listOf(
        HeroTierInfo(1, "RANK E", 0),
        HeroTierInfo(4, "RANK D", 1),
        HeroTierInfo(8, "RANK C", 2),
        HeroTierInfo(12, "RANK B", 3),
        HeroTierInfo(16, "RANK A", 4),
        HeroTierInfo(21, "RANK A+", 5),
        HeroTierInfo(26, "RANK S", 6),
        HeroTierInfo(31, "RANK S+", 7),
        HeroTierInfo(37, "RANK SS", 8),
        HeroTierInfo(44, "RANK SS+", 9),
        HeroTierInfo(52, "RANK SSS", 10),
        HeroTierInfo(60, "RANK ∞", 11)
    )

    fun getHeroTier(level: Int): HeroTierInfo {
        var cur = HERO_TIERS[0]
        for (t in HERO_TIERS) {
            if (level >= t.minLevel) cur = t
        }
        return cur
    }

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

    fun triggerHeroJump(context: Context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putLong(KEY_HERO_JUMP_TS, System.currentTimeMillis()).apply()
    }

    fun isHeroJumping(context: Context): Boolean {
        val ts = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(KEY_HERO_JUMP_TS, 0L)
        return (System.currentTimeMillis() - ts) in 0..2500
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
        var offset = 0
        if (!set.contains(today)) {
            offset = -1
            if (!set.contains(dateKeyOffset(-1))) return 0
        }
        var streak = 0
        while (set.contains(dateKeyOffset(offset))) {
            streak++
            offset--
            if (streak > 999) break
        }
        return streak
    }

    // 1:1 com xpNeededForLevel em src/data.js
    fun xpNeededForLevel(level: Int): Int {
        val n = max(0, level - 1)
        return (120.0 + n * 45.0 + n * n * 3.5).roundToInt()
    }

    fun isBefore1230(now: Calendar = Calendar.getInstance()): Boolean {
        val h = now.get(Calendar.HOUR_OF_DAY)
        val m = now.get(Calendar.MINUTE)
        return h < 12 || (h == 12 && m < 30)
    }

    // 1:1 com calcWorkoutReward em src/data.js
    fun calcSingleWorkoutReward(
        typeIdx: Int,
        minutes: Int,
        streakWeeks: Int = 0,
        morningBonus: Boolean = isBefore1230()
    ): SingleWorkoutReward {
        val opt = WORKOUT_OPTIONS[typeIdx.coerceIn(0, WORKOUT_OPTIONS.lastIndex)]
        val mins = minutes.coerceIn(5, 120)
        val mult = when {
            mins < 20 -> 0.85
            mins >= 60 -> 1.15
            mins >= 45 -> 1.08
            else -> 1.0
        }
        val morningMult = if (morningBonus) 1.1 else 1.0
        val streakMult = 1.0 + min(0.5, max(0, streakWeeks) * 0.05)
        val xp = max(8, (mins * opt.xpPerMin * mult * streakMult * morningMult).roundToInt())
        val gold = max(6, (xp * 0.38).roundToInt())
        val energy = if (mins >= 45) 2 else 1
        val primaryGain = max(1, ((mins / 25.0) * mult).roundToInt())
        val secondaryGain = if (mins >= 35) max(1, ((mins / 45.0) * mult).roundToInt()) else 0
        val stats = mutableMapOf(opt.primaryStat to primaryGain)
        if (secondaryGain > 0) stats[opt.secondaryStat] = (stats[opt.secondaryStat] ?: 0) + secondaryGain
        return SingleWorkoutReward(opt, mins, xp, gold, energy, stats)
    }

    // 1:1 com calcSessionWorkoutReward em src/data.js
    fun calcSessionPreview(
        entries: List<ComboEntry>,
        streakWeeks: Int,
        morningBonus: Boolean = isBefore1230()
    ): SessionPreview {
        val safe = if (entries.isEmpty()) listOf(ComboEntry(0, 30)) else entries
        val rewards = safe.map { calcSingleWorkoutReward(it.typeIdx, it.minutes, streakWeeks, morningBonus) }
        val count = rewards.size
        val comboMult = when {
            count >= 3 -> 1.08
            count == 2 -> 1.05
            else -> 1.0
        }
        val comboPct = ((comboMult - 1.0) * 100.0).roundToInt()
        var totalMin = 0
        var rawXp = 0
        var rawGold = 0
        var rawEnergy = 0
        val stats = mutableMapOf<String, Int>()
        for (r in rewards) {
            totalMin += r.minutes
            rawXp += r.xp
            rawGold += r.gold
            rawEnergy += r.energy
            for ((k, v) in r.stats) stats[k] = (stats[k] ?: 0) + v
        }
        return SessionPreview(
            xp = (rawXp * comboMult).roundToInt(),
            gold = (rawGold * comboMult).roundToInt(),
            energy = min(4, rawEnergy),
            totalMinutes = totalMin,
            comboPct = comboPct,
            count = count,
            rewards = rewards,
            stats = stats
        )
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

    // 1:1 com calcPersonaPlan em src/data.js (prioriza Grupo Royal se ativo!)
    fun calcRoyalSummary(state: JSONObject?): RoyalSummary? {
        val g = state?.optJSONObject("royalGroup")
        val hasGroup = g != null && g.optString("code", "").isNotBlank() && g.optString("groupDeadlineDate", "").isNotBlank()
        val p = if (hasGroup) g else state?.optJSONObject("persona")
        if (p == null) return null
        if (!hasGroup && !p.optBoolean("active", false)) return null
        val deadline = if (hasGroup) p.optString("groupDeadlineDate", "") else p.optString("deadlineDate", "")
        if (deadline.isBlank()) return null

        val fmt = SimpleDateFormat("yyyy-MM-dd", Locale.US)
        val nowMs = System.currentTimeMillis()
        val startMs = try { fmt.parse(p.optString("startDate", ""))?.time ?: nowMs } catch (_: Exception) { nowMs }
        val endMs = try { (fmt.parse(deadline)?.time ?: nowMs) + 86399000L } catch (_: Exception) { nowMs + 86400000L * 66 }

        val totalDays = max(7, ((endMs - startMs) / 86400000.0).roundToInt())
        val totalWeeks = max(1, ceil(totalDays / 7.0).toInt())
        val elapsedDays = max(0, floor((nowMs - startMs) / 86400000.0).toInt())
        val currentWeek = min(totalWeeks, (elapsedDays / 7) + 1)
        val daysLeft = max(0, ceil((endMs - nowMs) / 86400000.0).toInt())

        val startW = p.optDouble("startWeight", 90.0)
        val curW = p.optDouble("currentWeight", startW)
        val goalLoss = max(0.1, p.optDouble("goalLossKg", 6.0))

        val weights = DoubleArray(totalWeeks) { i -> if (i < 2) 1.35 else 1.0 }
        val weightSum = weights.sum()
        val thisWeekTarget = ((goalLoss * weights[currentWeek - 1]) / weightSum * 100.0).roundToInt() / 100.0

        val targetW = ((startW - goalLoss) * 10.0).roundToInt() / 10.0
        val actualLoss = (max(0.0, startW - curW) * 100.0).roundToInt() / 100.0
        val pct = min(100, ((actualLoss / goalLoss) * 100.0).roundToInt())
        val destinyPts = p.optInt("destinyPoints", 0)
        val barrierReduction = min(100, (pct * 0.85 + min(15, destinyPts * 3)).roundToInt())
        val bossBarrier = max(0, 100 - barrierReduction)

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
            bossBarrierPct = if (hasGroup) g!!.optInt("cachedBarrierPct", bossBarrier) else bossBarrier,
            deadlineDate = deadline,
            groupName = if (hasGroup) g!!.optString("groupName", "Guilda Royal") else null,
            groupMembers = if (hasGroup) max(1, g!!.optInt("cachedMemberCount", 1)) else 0,
            groupBarrierPct = if (hasGroup) g!!.optInt("cachedBarrierPct", bossBarrier) else bossBarrier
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

    fun setDraftMinutes(context: Context, mins: Int) {
        val clamped = mins.coerceIn(5, 120)
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putInt(KEY_DRAFT_MIN, clamped).apply()
    }

    fun adjustDraftMinutes(context: Context, delta: Int) {
        setDraftMinutes(context, getDraftMinutes(context) + delta)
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
        if (list.size >= 6) return
        list.add(ComboEntry(getDraftTypeIdx(context), getDraftMinutes(context)))
        saveComboList(context, list)
    }

    fun popOrClearDraftCombo(context: Context) {
        val list = getDraftCombo(context).toMutableList()
        if (list.isNotEmpty()) list.removeAt(list.lastIndex)
        saveComboList(context, list)
    }

    fun clearDraftCombo(context: Context) {
        saveComboList(context, emptyList())
    }

    private fun saveComboList(context: Context, list: List<ComboEntry>) {
        val arr = JSONArray()
        for (e in list) arr.put(JSONObject().apply { put("t", e.typeIdx); put("m", e.minutes) })
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_DRAFT_COMBO, arr.toString()).apply()
    }

    fun hasTrainedToday(state: JSONObject?): Boolean {
        val today = todayKey()
        val workouts = state?.optJSONArray("workouts") ?: return false
        for (i in 0 until min(8, workouts.length())) {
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
        val sess = calcSessionPreview(entries, streakWeeks)

        val isCombo = sess.count >= 2
        val firstOpt = sess.rewards[0].opt
        val name = if (isCombo) {
            "Híbrido (${sess.count}x): ${sess.rewards.joinToString(" + ") { it.opt.shortName }}"
        } else {
            firstOpt.name
        }
        val icon = if (isCombo) "sword" else firstOpt.icon

        var xp = state.optInt("xp", 0) + sess.xp
        var lv = max(1, state.optInt("level", 1))
        val stats = state.optJSONObject("stats") ?: JSONObject().apply {
            put("str", 5); put("end", 5); put("vit", 5); put("agi", 5)
        }
        for ((k, v) in sess.stats) {
            stats.put(k, stats.optInt(k, 5) + v)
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
        state.put("gold", state.optInt("gold", 0) + sess.gold)
        state.put("energy", min(4, state.optInt("energy", 2) + sess.energy))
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
            put("minutes", sess.totalMinutes)
            put("xp", sess.xp)
            put("note", "Via Widget")
        })
        for (i in 0 until min(90, oldList.length())) newList.put(oldList.get(i))
        state.put("workouts", newList)

        clearDraftCombo(context)
        saveCache(context, state)
        pushState(context, state)
        return state
    }

    // ===== GRUPOS ROYAL (ATÉ 3 ATIVOS) PARA WIDGET GUILDA ROYAL =====
    fun getGroupCodes(state: JSONObject?): List<String> {
        val out = mutableListOf<String>()
        val arr = state?.optJSONArray("royalGroups")
        if (arr != null) {
            for (i in 0 until arr.length()) {
                val c = arr.optJSONObject(i)?.optString("code", "")?.trim().orEmpty()
                if (c.isNotBlank() && !out.contains(c)) out.add(c)
            }
        }
        if (out.isEmpty()) {
            val single = state?.optJSONObject("royalGroup")?.optString("code", "")?.trim().orEmpty()
            if (single.isNotBlank()) out.add(single)
        }
        return out.take(3)
    }

    fun getSelectedWidgetGroupCode(context: Context, state: JSONObject?): String? {
        val codes = getGroupCodes(state)
        if (codes.isEmpty()) return null
        val idx = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(KEY_WIDGET_GROUP_IDX, 0)
        return codes[((idx % codes.size) + codes.size) % codes.size]
    }

    fun cycleWidgetGroupIndex(context: Context, state: JSONObject?) {
        val codes = getGroupCodes(state)
        if (codes.size <= 1) return
        val sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val cur = sp.getInt(KEY_WIDGET_GROUP_IDX, 0)
        sp.edit().putInt(KEY_WIDGET_GROUP_IDX, (cur + 1) % codes.size).apply()
    }

    fun getCachedGroupState(context: Context, code: String?): JSONObject? {
        if (code.isNullOrBlank()) return null
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(KEY_GROUP_CACHE_PREFIX + code, null) ?: return null
        return try { JSONObject(raw) } catch (_: Exception) { null }
    }

    fun fetchGroupState(context: Context, code: String?): JSONObject? {
        if (code.isNullOrBlank()) return null
        return try {
            val url = URL("$GROUP_URL?code=${URLEncoder.encode(code, "UTF-8")}")
            val conn = (url.openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 6000
                readTimeout = 6000
            }
            if (conn.responseCode == 200) {
                val body = conn.inputStream.bufferedReader().use { it.readText() }
                val grp = JSONObject(body).optJSONObject("group")
                if (grp != null) {
                    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                        .edit().putString(KEY_GROUP_CACHE_PREFIX + code, grp.toString()).apply()
                    return grp
                }
            }
            getCachedGroupState(context, code)
        } catch (_: Exception) {
            getCachedGroupState(context, code)
        }
    }
}
