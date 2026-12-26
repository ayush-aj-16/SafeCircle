package com.safecircle.android.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder

/**
 * SAFECIRCLE Native Android Foreground Service Blueprint
 *
 * Responsibilities on physical Android hardware (with explicit user consent):
 * - Runs location and optional on-device TensorFlow Lite distress sound inference
 *   with a persistent foreground notification complying with Android 14+ policies.
 * - Adapts GPS polling interval based on BatteryManager level and power-save state.
 * - Queues emergency events to local SQLite when offline and retries via WorkManager
 *   once connectivity is restored.
 * - Never uploads continuous raw audio by default.
 *
 * Required Manifest permissions (request at runtime with clear rationale):
 *   ACCESS_FINE_LOCATION, ACCESS_BACKGROUND_LOCATION (optional, journey only),
 *   RECORD_AUDIO (optional, VoiceGuard only), FOREGROUND_SERVICE,
 *   FOREGROUND_SERVICE_LOCATION, FOREGROUND_SERVICE_MICROPHONE, POST_NOTIFICATIONS,
 *   BLUETOOTH_SCAN / BLUETOOTH_ADVERTISE (optional relay), SEND_SMS (optional fallback).
 */
class SafeCircleForegroundService : Service() {

    companion object {
        const val CHANNEL_ID = "safecircle_active_safety"
        const val NOTIFICATION_ID = 1001
        const val ACTION_START = "com.safecircle.action.START_MONITORING"
        const val ACTION_STOP = "com.safecircle.action.STOP_MONITORING"
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
                return START_NOT_STICKY
            }
            else -> {
                startForeground(NOTIFICATION_ID, buildPersistentNotification())
                // Production integration hooks:
                // 1. FusedLocationProviderClient with battery-adaptive interval (10s active / 60s low-power)
                // 2. AudioRecord -> TFLite Interpreter (YAMNet / custom distress classes) strictly in memory
                // 3. Offline SQLite insert + WorkManager retry constraint (NetworkType.CONNECTED)
                return START_STICKY
            }
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "SafeCircle Active Protection",
                NotificationManager.IMPORTANCE_LOW,
            ).apply {
                description = "Persistent notice while SafeCircle journey tracking or VoiceGuard is active."
            }
            getSystemService(NotificationManager::class.java)?.createNotificationChannel(channel)
        }
    }

    private fun buildPersistentNotification(): Notification {
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }
        return builder
            .setContentTitle("SAFECIRCLE Protection Active")
            .setContentText("Adaptive GPS & on-device VoiceGuard standby. Tap to open or stop.")
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setOngoing(true)
            .build()
    }
}
