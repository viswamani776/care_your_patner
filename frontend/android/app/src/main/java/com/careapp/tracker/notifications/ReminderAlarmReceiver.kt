package com.careapp.tracker.notifications

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class ReminderAlarmReceiver : BroadcastReceiver() {
    companion object {
        const val EXTRA_REMINDER_ID = "reminder_id"
        const val EXTRA_TITLE = "title"
        const val EXTRA_BODY = "body"
        const val EXTRA_CATEGORY = "category"
        const val EXTRA_AMOUNT_ML = "amount_ml"
    }

    override fun onReceive(context: Context, intent: Intent) {
        val reminderId = intent.getStringExtra(EXTRA_REMINDER_ID) ?: return
        val title = intent.getStringExtra(EXTRA_TITLE) ?: "Care Reminder"
        val body = intent.getStringExtra(EXTRA_BODY) ?: "Time for your scheduled care routine"
        val category = intent.getStringExtra(EXTRA_CATEGORY) ?: "water"
        val amountMl = intent.getIntExtra(EXTRA_AMOUNT_ML, 0)

        NotificationHelper.showReminderNotification(
            context = context,
            reminderId = reminderId,
            title = title,
            body = body,
            category = category,
            amountMl = amountMl
        )

        AlarmStorage.removeAlarm(context, reminderId)
    }
}

