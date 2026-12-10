package com.careapp.tracker.notifications

import android.app.KeyguardManager
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class AlarmActivity : AppCompatActivity() {

    private var mediaPlayer: MediaPlayer? = null
    private var vibrator: Vibrator? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
            val km = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
            km.requestDismissKeyguard(this, null)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                    WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                    WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
            )
        }

        val reminderId = intent.getStringExtra(NotificationActionReceiver.EXTRA_REMINDER_ID) ?: "alarm"
        val title = intent.getStringExtra(NotificationActionReceiver.EXTRA_TITLE) ?: "Care Reminder"
        val body = intent.getStringExtra(NotificationActionReceiver.EXTRA_BODY) ?: "Time for your scheduled routine"
        val category = intent.getStringExtra(NotificationActionReceiver.EXTRA_CATEGORY) ?: "water"
        val amountMl = intent.getIntExtra(NotificationActionReceiver.EXTRA_AMOUNT_ML, 0)
        val notificationId = intent.getIntExtra(NotificationActionReceiver.EXTRA_NOTIFICATION_ID, reminderId.hashCode())

        val currentTime = SimpleDateFormat("hh:mm a", Locale.getDefault()).format(Date())

        // Build clean full-screen UI matching Care Your Partner green theme
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#126349"))
            setPadding(64, 96, 64, 96)
        }

        val badge = TextView(this).apply {
            text = "CARE YOUR PARTNER ALARM"
            textSize = 13f
            setTextColor(Color.parseColor("#DFF2E8"))
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
        }

        val timeView = TextView(this).apply {
            text = currentTime
            textSize = 48f
            setTextColor(Color.WHITE)
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setPadding(0, 32, 0, 16)
        }

        val titleView = TextView(this).apply {
            text = title
            textSize = 26f
            setTextColor(Color.WHITE)
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
        }

        val bodyView = TextView(this).apply {
            text = body
            textSize = 16f
            setTextColor(Color.parseColor("#E5F5EC"))
            gravity = Gravity.CENTER
            setPadding(0, 16, 0, 64)
        }

        val btnDone = Button(this).apply {
            text = "Mark Done"
            textSize = 16f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.parseColor("#126349"))
            setBackgroundColor(Color.WHITE)
            setPadding(48, 32, 48, 32)
            setOnClickListener {
                stopAlarmAndFinish(notificationId, reminderId, snooze = false, title, body, category, amountMl)
            }
        }

        val btnSnooze = Button(this).apply {
            text = "Snooze 10 min"
            textSize = 15f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#0D4E39"))
            setPadding(48, 28, 48, 28)
            setOnClickListener {
                stopAlarmAndFinish(notificationId, reminderId, snooze = true, title, body, category, amountMl)
            }
        }

        val spacer = TextView(this).apply { height = 28 }

        root.addView(badge)
        root.addView(timeView)
        root.addView(titleView)
        root.addView(bodyView)
        root.addView(btnDone)
        root.addView(spacer)
        root.addView(btnSnooze)

        setContentView(root)
        startAlarmSoundAndVibration()
    }

    private fun startAlarmSoundAndVibration() {
        val audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val isNormalMode = audioManager.ringerMode == AudioManager.RINGER_MODE_NORMAL

        if (isNormalMode) {
            try {
                val alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

                mediaPlayer = MediaPlayer().apply {
                    setDataSource(applicationContext, alarmUri)
                    setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_ALARM)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    isLooping = true
                    prepare()
                    start()
                }
            } catch (_: Exception) {
                // Ignore if audio device unavailable
            }
        }

        try {
            val pattern = longArrayOf(0, 600, 400, 600, 400)
            vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
                vm.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator?.vibrate(VibrationEffect.createWaveform(pattern, 0))
            } else {
                @Suppress("DEPRECATION")
                vibrator?.vibrate(pattern, 0)
            }
        } catch (_: Exception) {
            // Ignore if vibrator unavailable
        }
    }

    private fun stopAlarmAndFinish(
        notificationId: Int,
        reminderId: String,
        snooze: Boolean,
        title: String,
        body: String,
        category: String,
        amountMl: Int
    ) {
        mediaPlayer?.stop()
        mediaPlayer?.release()
        mediaPlayer = null
        vibrator?.cancel()

        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.cancel(notificationId)

        val actionIntent = Intent(this, NotificationActionReceiver::class.java).apply {
            action = if (snooze) {
                NotificationActionReceiver.ACTION_SNOOZE
            } else {
                NotificationActionReceiver.ACTION_MARK_DONE
            }
            putExtra(NotificationActionReceiver.EXTRA_REMINDER_ID, reminderId)
            putExtra(NotificationActionReceiver.EXTRA_NOTIFICATION_ID, notificationId)
            putExtra(NotificationActionReceiver.EXTRA_TITLE, title)
            putExtra(NotificationActionReceiver.EXTRA_BODY, body)
            putExtra(NotificationActionReceiver.EXTRA_CATEGORY, category)
            putExtra(NotificationActionReceiver.EXTRA_AMOUNT_ML, amountMl)
        }
        sendBroadcast(actionIntent)
        finish()
    }

    override fun onDestroy() {
        mediaPlayer?.stop()
        mediaPlayer?.release()
        mediaPlayer = null
        vibrator?.cancel()
        super.onDestroy()
    }
}

