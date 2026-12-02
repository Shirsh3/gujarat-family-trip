package com.finance.companion

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager

class SmsReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return
        var foundCandidate = false
        Telephony.Sms.Intents.getMessagesFromIntent(intent).forEach { message ->
            val parsed = SmsParser.parse(
                sender = message.originatingAddress,
                body = message.messageBody.orEmpty(),
                timestamp = message.timestampMillis
            )
            if (parsed != null) {
                SmsStore.add(context, parsed)
                foundCandidate = true
            }
        }
        if (foundCandidate && FinanceApi.hasDeviceToken(context)) {
            val constraints = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
            val work = OneTimeWorkRequestBuilder<SmsSyncWorker>().setConstraints(constraints).build()
            WorkManager.getInstance(context).enqueueUniqueWork("finance-sms-sync-now", ExistingWorkPolicy.KEEP, work)
        }
    }
}
