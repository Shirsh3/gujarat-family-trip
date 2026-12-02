package com.finance.companion

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

object SmsStore {
    private const val PREFS = "finance_companion_events"
    private const val KEY_EVENTS = "events"
    private const val MAX_EVENTS = 300

    @Synchronized
    fun add(context: Context, event: ParsedSmsTransaction) {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val existing = JSONArray(prefs.getString(KEY_EVENTS, "[]"))
        val row = JSONObject().apply {
            put("senderHint", event.senderHint)
            put("amountPaise", event.amountPaise)
            put("direction", event.direction)
            put("accountLast4", event.accountLast4 ?: JSONObject.NULL)
            put("merchant", event.merchant ?: JSONObject.NULL)
            put("occurredAtMillis", event.occurredAtMillis)
            put("confidence", event.confidence)
        }
        val next = JSONArray()
        next.put(row)
        for (i in 0 until minOf(existing.length(), MAX_EVENTS - 1)) next.put(existing.getJSONObject(i))
        prefs.edit().putString(KEY_EVENTS, next.toString()).apply()
    }

    fun all(context: Context): List<ParsedSmsTransaction> {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_EVENTS, "[]")
        val array = JSONArray(raw)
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
