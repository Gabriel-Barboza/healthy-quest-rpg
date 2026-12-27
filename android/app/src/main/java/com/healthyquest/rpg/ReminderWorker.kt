package com.healthyquest.rpg

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.util.Calendar
import kotlin.math.max

class ReminderWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {

    override fun doWork(): Result {
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        if (hour < 8 || hour > 21) return Result.success()

        val state = CloudSync.fetchState(applicationContext) ?: return Result.success()
        refreshAllWidgets(applicationContext)

        val name = state.optString("name", "Herói")
        val ml = state.optInt("waterTodayMl", 0)
        val goal = max(500, state.optInt("waterGoalMl", 2000))
        val faltam = max(0, goal - ml)
        val persona = state.optJSONObject("persona")
        val daysLeft = if (persona?.optBoolean("active") == true) CloudSync.calcDaysLeft(persona.optString("deadlineDate")) else null
        val dq = state.optJSONObject("dailyQuests")
        val trained = dq?.optBoolean("workout", false) == true

        val (title, body, tab) = when {
            !trained && hour >= 17 -> Triple(
                "⚔️ HORA DA BATALHA, $name!",
                if (daysLeft != null) "Faltam $daysLeft dias para o Dragão do Sedentarismo! 20 min de treino hoje recarregam sua Energia ⚡!"
                else "Seu Herói precisa treinar hoje! 15–30 min já evoluem seus atributos!",
                "workouts"
            )
            faltam > 0 -> Triple(
                "🚨 ALERTA DE SEDE — Healthy Quest RPG!",
                "Faltam $faltam ml para bater sua meta de água ($goal ml) e manter +15% ATK + Poções 🧪!",
                "health"
            )
            else -> return Result.success()
        }

        showNotification(title, body, tab)
        return Result.success()
    }

    private fun showNotification(title: String, body: String, tab: String) {
        val nm = applicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channelId = "healthy_quest_alerts"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val ch = NotificationChannel(channelId, "Lembretes Healthy Quest RPG", NotificationManager.IMPORTANCE_HIGH)
            nm.createNotificationChannel(ch)
        }
        val intent = Intent(applicationContext, MainActivity::class.java).apply {
            putExtra("tab", tab)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pi = PendingIntent.getActivity(
            applicationContext, 99, intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val notif = NotificationCompat.Builder(applicationContext, channelId)
            .setSmallIcon(R.drawable.ic_launcher_dragon)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .build()
        nm.notify(1001, notif)
    }
}
