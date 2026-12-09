package com.careapp.tracker.notifications

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.Build
import androidx.core.app.NotificationCompat
import com.careapp.tracker.MainActivity

object NotificationHelper {
    const val CHANNEL_HYDRATION = "care_hydration"
    const val CHANNEL_MEALS = "care_meals"
    const val CHANNEL_JUICE = "care_juice"
    const val CHANNEL_ACTIVITY = "care_activity"

    fun createChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        val channels = listOf(
            NotificationChannel(
                CHANNEL_HYDRATION,
                "Hydration Reminders",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Scheduled water intake and bottle refill reminders"
                enableLights(true)
                lightColor = Color.parseColor("#4DA3E8")
                enableVibration(true)
            },
            NotificationChannel(
                CHANNEL_MEALS,
                "Meal Reminders",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Daily breakfast, lunch, and dinner reminders"
                enableLights(true)
                lightColor = Color.parseColor("#126349")
                enableVibration(true)
            },
            NotificationChannel(
                CHANNEL_JUICE,
                "Fresh Juice Reminders",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Fresh juice and nutrition reminders"
                enableLights(true)
                lightColor = Color.parseColor("#C77C3B")
                enableVibration(true)
            },
            NotificationChannel(
                CHANNEL_ACTIVITY,
                "Daily Activities",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "General daily wellness activities"
            }
        )

        channels.forEach { manager.createNotificationChannel(it) }
    }

    fun channelForCategory(category: String): String = when (category) {
        "water" -> CHANNEL_HYDRATION
        "meal" -> CHANNEL_MEALS
        "juice" -> CHANNEL_JUICE
        else -> CHANNEL_ACTIVITY
    }

    fun showReminderNotification(
        context: Context,
        reminderId: String,
        title: String,
        body: String,
        category: String,
        amountMl: Int
    ) {
        createChannels(context)
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val notificationId = reminderId.hashCode()
        val channelId = channelForCategory(category)

        val openAppIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("reminderId", reminderId)
        }
        val contentPendingIntent = PendingIntent.getActivity(
            context,
            notificationId,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val doneIntent = Intent(context, NotificationActionReceiver::class.java).apply {
            action = NotificationActionReceiver.ACTION_MARK_DONE
            putExtra(NotificationActionReceiver.EXTRA_REMINDER_ID, reminderId)
            putExtra(NotificationActionReceiver.EXTRA_NOTIFICATION_ID, notificationId)
        }
        val donePendingIntent = PendingIntent.getBroadcast(
            context,
            notificationId + 1,
            doneIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val snoozeIntent = Intent(context, NotificationActionReceiver::class.java).apply {
            action = NotificationActionReceiver.ACTION_SNOOZE
            putExtra(NotificationActionReceiver.EXTRA_REMINDER_ID, reminderId)
            putExtra(NotificationActionReceiver.EXTRA_NOTIFICATION_ID, notificationId)
            putExtra(NotificationActionReceiver.EXTRA_TITLE, title)
            putExtra(NotificationActionReceiver.EXTRA_BODY, body)
            putExtra(NotificationActionReceiver.EXTRA_CATEGORY, category)
            putExtra(NotificationActionReceiver.EXTRA_AMOUNT_ML, amountMl)
        }
        val snoozePendingIntent = PendingIntent.getBroadcast(
            context,
            notificationId + 2,
            snoozeIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setAutoCancel(true)
            .setContentIntent(contentPendingIntent)
            .addAction(0, "Mark Done", donePendingIntent)
            .addAction(0, "Snooze 10m", snoozePendingIntent)

        manager.notify(notificationId, builder.build())
    }
}

