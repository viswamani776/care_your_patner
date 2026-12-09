package com.careapp.tracker.notifications

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class NotificationActionReceiver : BroadcastReceiver() {
    companion object {
        const val ACTION_MARK_DONE = "com.careapp.tracker.ACTION_MARK_DONE"
        const val ACTION_SNOOZE = "com.careapp.tracker.ACTION_SNOOZE"
        const val EXTRA_REMINDER_ID = "reminder_id"
        const val EXTRA_NOTIFICATION_ID = "notification_id"
        const val EXTRA_TITLE = "title"
        const val EXTRA_BODY = "body"
        const val EXTRA_CATEGORY = "category"
        const val EXTRA_AMOUNT_ML = "amount_ml"
    }

    override fun onReceive(context: Context, intent: Intent) {
        val reminderId = intent.getStringExtra(EXTRA_REMINDER_ID) ?: return
        val notificationId = intent.getIntExtra(EXTRA_NOTIFICATION_ID, reminderId.hashCode())

        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.cancel(notificationId)

        when (intent.action) {
            ACTION_MARK_DONE -> {
                AlarmScheduler.cancelAlarm(context, reminderId)
            }
            ACTION_SNOOZE -> {
                val title = intent.getStringExtra(EXTRA_TITLE) ?: "Care Reminder"
                val body = intent.getStringExtra(EXTRA_BODY) ?: "Snoozed reminder"
                val category = intent.getStringExtra(EXTRA_CATEGORY) ?: "water"
                val amountMl = intent.getIntExtra(EXTRA_AMOUNT_ML, 0)

                val snoozeTriggerMillis = System.currentTimeMillis() + 10 * 60_000L
                AlarmScheduler.scheduleAlarm(
                    context,
                    StoredAlarm(
                        reminderId = reminderId,
                        title = title,
                        body = body,
                        category = category,
                        triggerAtMillis = snoozeTriggerMillis,
                        amountMl = amountMl
                    )
                )
            }
        }
    }
}

