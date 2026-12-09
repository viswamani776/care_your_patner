package com.careapp.tracker.notifications

import android.app.AlarmManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        val validActions = setOf(
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_LOCKED_BOOT_COMPLETED,
            "android.intent.action.QUICKBOOT_POWERON",
            AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED
        )
        if (action !in validActions) return

        NotificationHelper.createChannels(context)
        val now = System.currentTimeMillis()
        val pendingAlarms = AlarmStorage.getAllAlarms(context)
        pendingAlarms.forEach { alarm ->
            if (alarm.triggerAtMillis > now) {
                AlarmScheduler.scheduleAlarm(context, alarm)
            } else {
                AlarmStorage.removeAlarm(context, alarm.reminderId)
            }
        }
    }
}

