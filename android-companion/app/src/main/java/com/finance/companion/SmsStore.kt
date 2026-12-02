package com.finance.companion

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

object SmsStore {
    private const val PREFS = "finance_companion_events"
    private const val KEY_EVENTS = "events"
    private const val MAX_EVENTS = 300

    private fun readRaw(context: Context): String {
        SecureStore.get(context, KEY_EVENTS)?.let { return it }
        val legacy = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_EVENTS, "[]") ?: "[]"
        if (legacy != "[]") {
            SecureStore.put(context, KEY_EVENTS, legacy)
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(KEY_EVENTS).apply()
        }
        return legacy
    }

    @Synchronized
    fun add(context: Context, event: ParsedSmsTransaction) {
        val existing = JSONArray(readRaw(context))
        val fingerprint = listOf(event.senderHint, event.amountPaise, event.direction, event.accountLast4.orEmpty(), event.occurredAtMillis).joinToString("|")
        for (i in 0 until existing.length()) {
            val old = existing.optJSONObject(i) ?: continue
            val oldFingerprint = listOf(old.optString("senderHint"), old.optLong("amountPaise"), old.optString("direction"), old.optString("accountLast4").takeIf { it != "null" }.orEmpty(), old.optLong("occurredAtMillis")).joinToString("|")
            if (oldFingerprint == fingerprint) return
        }
        val row = JSONObject().apply {
            put("senderHint", event.senderHint)
            put("amountPaise", event.amountPaise)
            put("direction", event.direction)
            put("accountLast4", event.accountLast4 ?: JSONObject.NULL)
            put("merchant", event.merchant ?: JSONObject.NULL)
            put("occurredAtMillis", event.occurredAtMillis)
            put("confidence", event.confidence)
        }
        val next = JSONArray().put(row)
        for (i in 0 until minOf(existing.length(), MAX_EVENTS - 1)) next.put(existing.getJSONObject(i))
        SecureStore.put(context, KEY_EVENTS, next.toString())
    }

    fun all(context: Context): List<ParsedSmsTransaction> {
        val array = JSONArray(readRaw(context))
        return (0 until array.length()).mapNotNull { i ->
            val o = array.optJSONObject(i) ?: return@mapNotNull null
            ParsedSmsTransaction(
                senderHint = o.optString("senderHint", "UNKNOWN"),
                amountPaise = o.optLong("amountPaise"),
                direction = o.optString("direction"),
                accountLast4 = o.optString("accountLast4").takeIf { it.isNotBlank() && it != "null" },
                merchant = o.optString("merchant").takeIf { it.isNotBlank() && it != "null" },
                occurredAtMillis = o.optLong("occurredAtMillis"),
                confidence = o.optString("confidence", "low")
            )
        }
    }
}
