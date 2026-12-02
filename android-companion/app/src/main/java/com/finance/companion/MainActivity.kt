package com.finance.companion

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.database.Cursor
import android.os.Bundle
import android.provider.Telephony
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.text.DateFormat
import java.util.Date

class MainActivity : Activity() {
    private lateinit var content: LinearLayout
    private val permissions = arrayOf(Manifest.permission.READ_SMS, Manifest.permission.RECEIVE_SMS)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        render()
    }

    override fun onResume() {
        super.onResume()
        if (::content.isInitialized) showEvents()
    }

    private fun render() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(36, 48, 36, 32)
        }
        val title = TextView(this).apply {
            text = "Finance Companion"
            textSize = 26f
        }
        val intro = TextView(this).apply {
            text = "This companion looks for financial transaction alerts on this device. It filters and parses messages on the phone. It does not upload SMS messages or message history in this prototype."
            textSize = 15f
            setPadding(0, 18, 0, 20)
        }
        val permissionButton = Button(this).apply {
            text = "Enable SMS scanning"
            setOnClickListener {
                requestPermissions(permissions, 100)
            }
        }
        val scanButton = Button(this).apply {
            text = "Scan recent inbox messages"
            setOnClickListener {
                if (hasPermissions()) scanInbox() else requestPermissions(permissions, 100)
            }
        }
        val heading = TextView(this).apply {
            text = "Detected transaction alerts"
            textSize = 20f
            setPadding(0, 22, 0, 10)
        }
        content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        val scroll = ScrollView(this).apply {
            addView(content)
        }
        root.addView(title)
        root.addView(intro)
        root.addView(permissionButton)
        root.addView(scanButton)
        root.addView(heading)
        root.addView(scroll, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(root)
        showEvents()
    }

    private fun hasPermissions(): Boolean =
        permissions.all { checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }

    private fun scanInbox() {
        if (!hasPermissions()) return
        val projection = arrayOf(Telephony.Sms._ID, Telephony.Sms.ADDRESS, Telephony.Sms.BODY, Telephony.Sms.DATE)
        val cursor: Cursor? = contentResolver.query(
            Telephony.Sms.Inbox.CONTENT_URI,
            projection,
            null,
            null,
            "${Telephony.Sms.DATE} DESC LIMIT 500"
        )
        cursor?.use {
            val addressIndex = it.getColumnIndex(Telephony.Sms.ADDRESS)
            val bodyIndex = it.getColumnIndex(Telephony.Sms.BODY)
            val dateIndex = it.getColumnIndex(Telephony.Sms.DATE)
            while (it.moveToNext()) {
                val parsed = SmsParser.parse(
                    sender = it.getString(addressIndex),
                    body = it.getString(bodyIndex).orEmpty(),
                    timestamp = it.getLong(dateIndex)
                )
                if (parsed != null) SmsStore.add(this, parsed)
            }
        }
        showEvents()
    }

    private fun showEvents() {
        if (!::content.isInitialized) return
        content.removeAllViews()
        val events = SmsStore.all(this)
        if (events.isEmpty()) {
            content.addView(TextView(this).apply { text = "No transaction alerts detected yet."; textSize = 15f })
            return
        }
        events.forEach { event ->
            val item = TextView(this).apply {
                val amount = "₹" + "%.2f".format(event.amountPaise / 100.0)
                val account = event.accountLast4?.let { " · ••$it" } ?: ""
                val merchant = event.merchant?.let { " · $it" } ?: ""
                val date = DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(Date(event.occurredAtMillis))
                text = "${event.direction.uppercase()}  $amount$account$merchant\n${event.senderHint} · $date · ${event.confidence} confidence"
                textSize = 14f
                setPadding(0, 12, 0, 12)
            }
            content.addView(item)
            val divider = TextView(this).apply { text = "────────────────────────"; gravity = Gravity.CENTER }
            content.addView(divider)
        }
    }
}
