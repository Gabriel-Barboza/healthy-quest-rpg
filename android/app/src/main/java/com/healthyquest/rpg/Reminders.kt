package com.healthyquest.rpg

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import org.json.JSONObject
import java.util.Calendar
import java.util.concurrent.TimeUnit
import kotlin.math.max
import kotlin.math.roundToInt

object Reminders {
    const val CHANNEL = "healthy_quest_alerts"
    private const val PREFS = "hq_reminder_prefs"
    private const val ALARM_CODE = 7001
    const val ID_TEST = 1000
    const val ID_WATER = 1001
    const val ID_WORKOUT = 1002

    fun ensureChannel(ctx: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (nm.getNotificationChannel(CHANNEL) != null) return
        val ch = NotificationChannel(CHANNEL, "Lembretes Healthy Quest RPG", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "Avisos de água e treino"
            enableVibration(true)
            vibrationPattern = longArrayOf(0, 220, 120, 220)
            enableLights(true)
        }
        nm.createNotificationChannel(ch)
    }

    fun notificationsEnabled(ctx: Context): Boolean = NotificationManagerCompat.from(ctx).areNotificationsEnabled()

    fun setPrefs(ctx: Context, waterMin: Int, workoutTime: String) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putInt("water_min", waterMin.coerceIn(0, 360))
            .putString("workout_time", if (Regex("^\\d{1,2}:\\d{2}$").matches(workoutTime)) workoutTime else "18:00")
            .apply()
    }

    /** WorkManager (15 min) + cadeia de alarmes (20 min): o que o sistema matar, o outro cobre. */
    fun schedule(ctx: Context) {
        ensureChannel(ctx)
        val req = PeriodicWorkRequestBuilder<ReminderWorker>(15, TimeUnit.MINUTES).build()
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(
            "healthy_quest_reminders_v2",
            ExistingPeriodicWorkPolicy.UPDATE,
            req
        )
        scheduleAlarm(ctx, 2 * 60_000L)
    }

    fun scheduleAlarm(ctx: Context, delayMs: Long) {
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val pi = PendingIntent.getBroadcast(
            ctx, ALARM_CODE, Intent(ctx, ReminderAlarmReceiver::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        try {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + delayMs, pi)
        } catch (_: Exception) {
        }
    }

    private fun startOfToday8h(): Long {
        val c = Calendar.getInstance()
        c.set(Calendar.HOUR_OF_DAY, 8); c.set(Calendar.MINUTE, 0); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0)
        return c.timeInMillis
    }

    private fun fmtElapsed(ms: Long): String {
        val totalMin = max(1L, ms / 60_000L)
        val h = totalMin / 60
        val m = totalMin % 60
        return if (h > 0) "${h}h${if (m > 0) " ${m}min" else ""}" else "${m} min"
    }

    fun run(ctx: Context) {
        val cal = Calendar.getInstance()
        val hour = cal.get(Calendar.HOUR_OF_DAY)
        if (hour < 8 || hour >= 22) return
        if (!notificationsEnabled(ctx)) return

        val state: JSONObject = CloudSync.fetchState(ctx) ?: CloudSync.getCachedState(ctx) ?: return
        refreshAllWidgets(ctx)

        val sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val now = System.currentTimeMillis()
        val today = CloudSync.todayKey()
        val sameDay = state.optString("lastActiveDate") == today

        val name = state.optString("name", "Herói")
        val goal = max(500, state.optInt("waterGoalMl", 2000))
        val ml = if (sameDay) state.optInt("waterTodayMl", 0) else 0
        val faltam = max(0, goal - ml)
        val pct = ((ml.toDouble() / goal) * 100).roundToInt()
        val trained = (sameDay && state.optJSONObject("dailyQuests")?.optBoolean("workout", false) == true) || CloudSync.hasTrainedToday(state)
        val royal = CloudSync.calcRoyalSummary(state)

        // ===== ÁGUA =====
        val waterEveryMin = sp.getInt("water_min", 60)
        if (waterEveryMin > 0 && ml < goal) {
            val everyMs = waterEveryMin * 60_000L
            val lastWater = state.optLong("lastWaterTs", 0L)
            val ref = max(if (sameDay) lastWater else 0L, startOfToday8h())
            val since = now - ref
            if (since >= everyMs && now - sp.getLong("last_water_notif", 0L) >= everyMs) {
                val morning = hour < 12 || (hour == 12 && cal.get(Calendar.MINUTE) < 30)
                val body = if (morning && pct < 50) {
                    "Bônus da manhã vale até 12:30! Já faz ${fmtElapsed(since)} sem água. Faltam ${goal / 2 - ml} ml para os 50% ($ml/$goal ml)."
                } else {
                    "Já faz ${fmtElapsed(since)} sem água, $name! Você está em $pct% ($ml/$goal ml). Beba +400 ml agora e mantenha o streak 💧"
                }
                notify(ctx, ID_WATER, "🚨 ALERTA DE SEDE!", body, "health")
                sp.edit().putLong("last_water_notif", now).apply()
            }
        }

        // ===== TREINO =====
        val parts = (sp.getString("workout_time", "18:00") ?: "18:00").split(":")
        val wMin = (parts.getOrNull(0)?.toIntOrNull() ?: 18) * 60 + (parts.getOrNull(1)?.toIntOrNull() ?: 0)
        val nowMin = hour * 60 + cal.get(Calendar.MINUTE)
        if (!trained && nowMin >= wMin && now - sp.getLong("last_workout_notif", 0L) >= 3 * 3_600_000L) {
            val body = if (royal != null) {
                "Faltam ${royal.daysLeft} dias para o Dragão do Sedentarismo e hoje você ainda não treinou. 20 min já recarregam sua Energia ⚡"
            } else {
                "Hoje ainda não teve treino, $name. 15–30 min já evoluem seus atributos e protegem seu streak 🔥"
            }
            notify(ctx, ID_WORKOUT, "⚔️ HORA DA BATALHA!", body, "workouts")
            sp.edit().putLong("last_workout_notif", now).apply()
        }
    }

    fun notify(ctx: Context, id: Int, title: String, body: String, tab: String) {
        ensureChannel(ctx)
        if (!notificationsEnabled(ctx)) return
        val intent = Intent(ctx, MainActivity::class.java).apply {
            putExtra("tab", tab)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pi = PendingIntent.getActivity(
            ctx, 900 + id, intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val n = NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_hq)
            .setColor(0xFFFACC15.toInt())
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .build()
        try {
            NotificationManagerCompat.from(ctx).notify(id, n)
        } catch (_: SecurityException) {
        }
    }

    fun showTest(ctx: Context) {
        notify(ctx, ID_TEST, "🔔 Teste do Healthy Quest!", "Se você está lendo isto, os avisos nativos estão funcionando ✅", "health")
    }
}
