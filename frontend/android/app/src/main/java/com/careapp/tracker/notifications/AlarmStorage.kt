package com.careapp.tracker.notifications

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class StoredAlarm(
    val reminderId: String,
    val title: String,
    val body: String,
    val category: String,
    val triggerAtMillis: Long,
    val amountMl: Int
)

object AlarmStorage {
    private const val PREFS_NAME = "care_app_alarms"
    private const val KEY_ALARMS = "scheduled_alarms"

    fun saveAlarm(context: Context, alarm: StoredAlarm) {
        val current = getAllAlarms(context).filter { it.reminderId != alarm.reminderId }.toMutableList()
        current.add(alarm)
        persist(context, current)
    }

    fun removeAlarm(context: Context, reminderId: String) {
        val filtered = getAllAlarms(context).filter { it.reminderId != reminderId }
        persist(context, filtered)
    }

    fun getAllAlarms(context: Context): List<StoredAlarm> {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_ALARMS, "[]") ?: "[]"
        val arr = JSONArray(raw)
        val list = mutableListOf<StoredAlarm>()
        for (i in 0 until arr.length()) {
            val obj = arr.getJSONObject(i)
            list.add(
                StoredAlarm(
                    reminderId = obj.getString("reminderId"),
                    title = obj.getString("title"),
                    body = obj.getString("body"),
                    category = obj.optString("category", "water"),
                    triggerAtMillis = obj.getLong("triggerAtMillis"),
                    amountMl = obj.optInt("amountMl", 0)
                )
            )
        }
        return list
    }

    private fun persist(context: Context, alarms: List<StoredAlarm>) {
        val arr = JSONArray()
        alarms.forEach { alarm ->
            val obj = JSONObject().apply {
                put("reminderId", alarm.reminderId)
                put("title", alarm.title)
                put("body", alarm.body)
                put("category", alarm.category)
                put("triggerAtMillis", alarm.triggerAtMillis)
                put("amountMl", alarm.amountMl)
            }
            arr.put(obj)
        }
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_ALARMS, arr.toString())
            .apply()
    }
}

