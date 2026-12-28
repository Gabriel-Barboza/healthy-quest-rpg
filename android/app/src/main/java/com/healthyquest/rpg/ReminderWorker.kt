package com.healthyquest.rpg

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.work.Worker
import androidx.work.WorkerParameters

class ReminderWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    override fun doWork(): Result {
        try {
            Reminders.run(applicationContext)
        } catch (_: Exception) {
        }
        return Result.success()
    }
}

class ReminderAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val pending = goAsync()
        Thread {
            try {
                Reminders.run(context.applicationContext)
            } catch (_: Exception) {
            } finally {
                Reminders.scheduleAlarm(context.applicationContext, 20 * 60_000L)
                pending.finish()
            }
        }.start()
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Reminders.schedule(context.applicationContext)
    }
}
