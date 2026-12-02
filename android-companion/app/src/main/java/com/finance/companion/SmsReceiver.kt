package com.finance.companion

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony

class SmsReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return
        Telephony.Sms.Intents.getMessagesFromIntent(intent).forEach { message ->
            val parsed = SmsParser.parse(
                sender = message.originatingAddress,
                body = message.messageBody.orEmpty(),
                timestamp = message.timestampMillis
            )
            if (parsed != null) SmsStore.add(context, parsed)
        }
    }
}
