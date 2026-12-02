package com.finance.companion

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

object FinanceApi {
    private const val PREFS = "finance_api_settings"
    private const val COOKIE = "finance_cookie"
    private const val DEVICE_TOKEN = "device_token"
    private const val DEVICE_ID = "device_id"
    fun baseUrl(context: Context): String = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("base_url", "")?.trim()?.trimEnd('/') ?: ""
    fun saveBaseUrl(context: Context, value: String) { context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("base_url", value.trim().trimEnd('/')).apply() }
    fun isConfigured(context: Context) = baseUrl(context).startsWith("https://")
    private fun request(context: Context, path: String, method: String = "GET", body: JSONObject? = null, bearer: String? = null): JSONObject {
        val base = baseUrl(context)
        require(base.startsWith("https://")) { "Set your secure Finance API URL first (https://)." }
        val connection = URL(base + path).openConnection() as HttpURLConnection
        connection.requestMethod = method
        connection.connectTimeout = 12000
        connection.readTimeout = 15000
        connection.setRequestProperty("Accept", "application/json")
        connection.setRequestProperty("Content-Type", "application/json")
        SecureStore.get(context, COOKIE)?.let { connection.setRequestProperty("Cookie", it) }
        if (bearer != null) connection.setRequestProperty("Authorization", "Bearer " + bearer)
        if (body != null) {
            connection.doOutput = true
            connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
        }
        try {
            connection.getHeaderField("Set-Cookie")?.substringBefore(";")?.let { SecureStore.put(context, COOKIE, it) }
            val stream = if (connection.responseCode in 200..299) connection.inputStream else connection.errorStream
            val text = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            val result = if (text.isBlank()) JSONObject() else JSONObject(text)
            if (connection.responseCode !in 200..299) throw IllegalStateException(result.optString("error", "Request failed (" + connection.responseCode + ")."))
            return result
        } finally { connection.disconnect() }
    }
    fun register(context: Context, email: String, displayName: String, password: String) = request(context, "/api/finance/auth/register", "POST", JSONObject().put("email", email).put("displayName", displayName).put("password", password))
    fun login(context: Context, email: String, password: String) = request(context, "/api/finance/auth/login", "POST", JSONObject().put("email", email).put("password", password))
    fun registerDevice(context: Context, deviceName: String = android.os.Build.MODEL): JSONObject {
        val result = request(context, "/api/finance/devices/register", "POST", JSONObject().put("deviceName", deviceName))
        SecureStore.put(context, DEVICE_TOKEN, result.getString("deviceToken"))
        SecureStore.put(context, DEVICE_ID, result.getString("deviceId"))
        return result
    }
    fun bootstrap(context: Context) = request(context, "/api/finance/bootstrap")
    fun syncSms(context: Context, events: List<ParsedSmsTransaction>): JSONObject {
        val token = SecureStore.get(context, DEVICE_TOKEN) ?: throw IllegalStateException("This phone is not paired yet. Sign in and pair this device.")
        var accepted = 0
        var duplicates = 0
        events.chunked(50).forEach { batch ->
            val array = JSONArray()
            batch.forEach { e -> array.put(JSONObject().put("amountPaise", e.amountPaise).put("direction", e.direction)
                .put("accountLast4", e.accountLast4 ?: JSONObject.NULL).put("senderHint", e.senderHint)
                .put("merchant", e.merchant ?: "").put("occurredAtMillis", e.occurredAtMillis)) }
            val result = request(context, "/api/finance/sms/ingest", "POST", JSONObject().put("events", array), token)
            accepted += result.optInt("accepted")
            duplicates += result.optInt("duplicates")
        }
        return JSONObject().put("ok", true).put("accepted", accepted).put("duplicates", duplicates)
    }

    fun createAccount(context: Context, institution: String, name: String, type: String, openingBalancePaise: Long): JSONObject =
        request(context, "/api/finance/accounts", "POST", JSONObject()
            .put("institution", institution).put("name", name).put("accountType", type)
            .put("openingBalancePaise", openingBalancePaise))

    fun createTransaction(context: Context, accountId: Long, amountPaise: Long, type: String, date: String, merchant: String): JSONObject =
        request(context, "/api/finance/transactions", "POST", JSONObject()
            .put("accountId", accountId).put("amountPaise", amountPaise).put("type", type)
            .put("date", date).put("merchant", merchant).put("source", "manual"))

    fun reviewSms(context: Context, eventId: Long, status: String, accountId: Long? = null, transactionId: Long? = null): JSONObject {
        val body = JSONObject().put("status", status)
        if (accountId != null) body.put("accountId", accountId)
        if (transactionId != null) body.put("canonicalTransactionId", transactionId)
        return request(context, "/api/finance/sms/events/" + eventId + "/review", "POST", body)
    }
    fun logout(context: Context) {
        val deviceId = SecureStore.get(context, DEVICE_ID)
        if (deviceId != null) try { request(context, "/api/finance/devices/" + deviceId + "/revoke", "POST", JSONObject()) } catch (_: Exception) {}
        try { request(context, "/api/finance/auth/logout", "POST", JSONObject()) } catch (_: Exception) {}
        SecureStore.remove(context, COOKIE)
        SecureStore.remove(context, DEVICE_TOKEN)
        SecureStore.remove(context, DEVICE_ID)
    }
    fun hasDeviceToken(context: Context) = SecureStore.get(context, DEVICE_TOKEN) != null
}
