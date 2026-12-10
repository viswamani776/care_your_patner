package com.careapp.tracker.notifications

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.ContextCompat
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback

@CapacitorPlugin(
    name = "CareNotifications",
    permissions = [
        Permission(
            alias = "notifications",
            strings = [Manifest.permission.POST_NOTIFICATIONS]
        )
    ]
)
class CareNotificationsPlugin : Plugin() {

    @PluginMethod
    fun createNotificationChannels(call: PluginCall) {
        NotificationHelper.createChannels(context)
        call.resolve()
    }

    @PluginMethod
    override fun checkPermissions(call: PluginCall) {
        val canExact = AlarmScheduler.canScheduleExactAlarms(context)
        val postGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }

        val result = JSObject().apply {
            put("canScheduleExactAlarms", canExact)
            put("postNotificationsGranted", postGranted)
            put("androidSdkInt", Build.VERSION.SDK_INT)
        }
        call.resolve(result)
    }

    @PluginMethod
    fun requestPostNotificationsPermission(call: PluginCall) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            call.resolve(JSObject().put("granted", true))
            return
        }
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            call.resolve(JSObject().put("granted", true))
        } else {
            requestPermissionForAlias("notifications", call, "notificationsPermissionCallback")
        }
    }

    @PermissionCallback
    private fun notificationsPermissionCallback(call: PluginCall) {
        val granted = getPermissionState("notifications") == PermissionState.GRANTED
        call.resolve(JSObject().put("granted", granted))
    }

    @PluginMethod
    fun openExactAlarmSettings(call: PluginCall) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                data = Uri.parse("package:${context.packageName}")
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        }
        call.resolve()
    }

    @PluginMethod
    fun scheduleReminder(call: PluginCall) {
        val reminderId = call.getString("reminderId") ?: run {
            call.reject("reminderId is required")
            return
        }
        val title = call.getString("title") ?: "Care Reminder"
        val body = call.getString("body") ?: "Scheduled care routine"
        val category = call.getString("category") ?: "water"
        val triggerAtMillis = call.getLong("triggerAtMillis") ?: run {
            call.reject("triggerAtMillis is required")
            return
        }
        val amountMl = call.getInt("amountMl") ?: 0

        val exact = AlarmScheduler.scheduleAlarm(
            context,
            StoredAlarm(
                reminderId = reminderId,
                title = title,
                body = body,
                category = category,
                triggerAtMillis = triggerAtMillis,
                amountMl = amountMl
            )
        )

        val res = JSObject().apply {
            put("scheduled", true)
            put("exact", exact)
        }
        call.resolve(res)
    }

    @PluginMethod
    fun cancelReminder(call: PluginCall) {
        val reminderId = call.getString("reminderId") ?: run {
            call.reject("reminderId is required")
            return
        }
        AlarmScheduler.cancelAlarm(context, reminderId)
        call.resolve()
    }

    @PluginMethod
    fun sendTestNotification(call: PluginCall) {
        val title = call.getString("title") ?: "Drink Water · 300 ml"
        val body = call.getString("body") ?: "Time to hydrate!"
        val category = call.getString("category") ?: "water"

        NotificationHelper.showReminderNotification(
            context = context,
            reminderId = "test-notification",
            title = title,
            body = body,
            category = category,
            amountMl = 300
        )
        call.resolve()
    }
}

