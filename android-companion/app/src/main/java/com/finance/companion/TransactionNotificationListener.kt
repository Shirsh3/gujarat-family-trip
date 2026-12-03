package com.finance.companion

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager

/**
 * Receives notifications only after the user explicitly enables Notification Access
 * for Finance Companion in Android system settings.
 */
class TransactionNotificationListener : NotificationListenerService() {
    override fun onNotificationPosted(sbn: StatusBarNotification) {
        val extras = sbn.notification.extras ?: return
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
        val text = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()
            ?.takeIf { it.isNotBlank() }
            ?: extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty()
        if (text.isBlank()) return

        // Only structured debit/credit alerts are retained; raw notification text is not stored.
        val parsed = SmsParser.parse(
            sender = title.ifBlank { sbn.packageName },
            body = text,
            timestamp = sbn.postTime
        ) ?: return

        SmsStore.add(this, parsed)
        if (FinanceApi.hasDeviceToken(this)) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()
            val work = OneTimeWorkRequestBuilder<SmsSyncWorker>()
                .setConstraints(constraints)
                .build()
            WorkManager.getInstance(this).enqueueUniqueWork(
                "finance-transaction-notification-sync",
                ExistingWorkPolicy.KEEP,
                work
            )
        }
    }
}
