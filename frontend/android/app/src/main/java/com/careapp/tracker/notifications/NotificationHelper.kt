package com.careapp.tracker.notifications

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import com.careapp.tracker.MainActivity

object NotificationHelper {
    const val CHANNEL_HYDRATION = "care_hydration_alarm"
    const val CHANNEL_MEALS = "care_meals_alarm"
    const val CHANNEL_JUICE = "care_juice_alarm"
    const val CHANNEL_ACTIVITY = "care_activity_alarm"

    private fun getAlarmSoundUri(): Uri {
        return RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
    }

    fun createChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        val alarmSound = getAlarmSoundUri()
        val alarmAudioAttrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        val pattern = longArrayOf(0, 500, 300, 500, 300, 500)

        val channels = listOf(
            NotificationChannel(
                CHANNEL_HYDRATION,
                "Hydration Alarms",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Alarm reminders for water intake"
                enableLights(true)
                lightColor = Color.parseColor("#4DA3E8")
                enableVibration(true)
                vibrationPattern = pattern
                setSound(alarmSound, alarmAudioAttrs)
            },
            NotificationChannel(
                CHANNEL_MEALS,
                "Meal Alarms",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Alarm reminders for breakfast, lunch, and dinner"
                enableLights(true)
                lightColor = Color.parseColor("#126349")
                enableVibration(true)
                vibrationPattern = pattern
                setSound(alarmSound, alarmAudioAttrs)
            },
            NotificationChannel(
                CHANNEL_JUICE,
                "Fresh Juice Alarms",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Alarm reminders for fresh juice"
                enableLights(true)
                lightColor = Color.parseColor("#C77C3B")
                enableVibration(true)
                vibrationPattern = pattern
                setSound(alarmSound, alarmAudioAttrs)
            },
            NotificationChannel(
                CHANNEL_ACTIVITY,
                "Daily Activity Alarms",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Alarm reminders for daily wellness activities"
                enableVibration(true)
                vibrationPattern = pattern
                setSound(alarmSound, alarmAudioAttrs)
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

        val fullScreenIntent = Intent(context, AlarmActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(NotificationActionReceiver.EXTRA_REMINDER_ID, reminderId)
            putExtra(NotificationActionReceiver.EXTRA_NOTIFICATION_ID, notificationId)
            putExtra(NotificationActionReceiver.EXTRA_TITLE, title)
            putExtra(NotificationActionReceiver.EXTRA_BODY, body)
            putExtra(NotificationActionReceiver.EXTRA_CATEGORY, category)
            putExtra(NotificationActionReceiver.EXTRA_AMOUNT_ML, amountMl)
        }
        val fullScreenPendingIntent = PendingIntent.getActivity(
            context,
            notificationId + 10,
            fullScreenIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setSound(getAlarmSoundUri(), AudioManager.STREAM_ALARM)
            .setFullScreenIntent(fullScreenPendingIntent, true)
            .setAutoCancel(true)
            .setContentIntent(fullScreenPendingIntent)
            .addAction(0, "Mark Done", donePendingIntent)
            .addAction(0, "Snooze 10m", snoozePendingIntent)

        val notification = builder.build()
        notification.flags = notification.flags or Notification.FLAG_INSISTENT
        manager.notify(notificationId, notification)
    }
}

