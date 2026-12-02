package com.finance.companion

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.database.Cursor
import android.os.Bundle
import android.provider.Telephony
import android.text.InputType
import android.view.Gravity
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.text.DateFormat
import java.util.Date
import java.util.concurrent.TimeUnit

class MainActivity : Activity() {
    private lateinit var content: LinearLayout
    private lateinit var status: TextView
    private lateinit var baseUrl: EditText
    private lateinit var email: EditText
    private lateinit var password: EditText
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
            setPadding(32, 36, 32, 24)
        }
        val scroll = ScrollView(this)
        val page = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        scroll.addView(page)
        page.addView(TextView(this).apply { text = "Finance Manager"; textSize = 27f })
        page.addView(TextView(this).apply {
            text = "Your accounts, transactions and SMS alerts in one private ledger."
            textSize = 15f
            setPadding(0, 8, 0, 16)
        })

        page.addView(sectionTitle("Connect your Finance account"))
        baseUrl = field("Finance API base URL (https://…)", FinanceApi.baseUrl(this))
        email = field("Email address", "")
        email.inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS
        password = field("Password", "")
        password.inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
        page.addView(actionButton("Sign in and pair this phone") {
            FinanceApi.saveBaseUrl(this, baseUrl.text.toString())
            val address = email.text.toString().trim()
            val secret = password.text.toString()
            if (address.isBlank() || secret.isBlank()) {
                showStatus("Enter your Finance email and password.")
            } else runAsync("Signing in and registering this phone…") {
                FinanceApi.login(this, address, secret)
                FinanceApi.registerDevice(this)
                scheduleSync()
                "Phone paired. SMS candidates can now sync securely."
            }
        })
        page.addView(actionButton("Refresh account overview") {
            FinanceApi.saveBaseUrl(this, baseUrl.text.toString())
            runAsync("Loading your Finance ledger…") {
                val data = FinanceApi.bootstrap(this)
                val accounts = data.optJSONArray("accounts")?.length() ?: 0
                val transactions = data.optJSONArray("transactions")?.length() ?: 0
                "Connected. $accounts accounts · $transactions transactions."
            }
        })
        page.addView(actionButton("Sync detected SMS alerts now") {
            runAsync("Syncing structured transaction candidates…") {
                val result = FinanceApi.syncSms(this, SmsStore.all(this))
                "Sync complete: ${result.optInt("accepted")} new candidates, ${result.optInt("duplicates")} repeats."
            }
        })
        page.addView(actionButton("Sign out and unpair this phone") {
            Thread {
                FinanceApi.logout(this)
                runOnUiThread { showStatus("Signed out. This phone's device token was removed.") }
            }.start()
        })

        status = TextView(this).apply {
            text = if (FinanceApi.hasDeviceToken(this@MainActivity)) "This phone is paired." else "Not connected yet."
            textSize = 14f
            setPadding(0, 10, 0, 16)
        }
        page.addView(status)
        page.addView(sectionTitle("On-device SMS detection"))
        page.addView(TextView(this).apply {
            text = "Only parsed transaction fields are queued. Raw message bodies, OTPs, phone numbers and unrelated messages are not uploaded. New candidates remain pending review in Finance Manager; they do not automatically change your ledger."
            textSize = 14f
            setPadding(0, 4, 0, 12)
        })
        page.addView(actionButton("Enable SMS scanning") {
            requestPermissions(permissions, 100)
        })
        page.addView(actionButton("Scan recent inbox messages") {
            if (hasPermissions()) scanInbox() else requestPermissions(permissions, 100)
        })
        page.addView(sectionTitle("Detected transaction alerts"))
        content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        page.addView(content)
        root.addView(scroll, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(root)
        showEvents()
    }

    private fun field(hint: String, value: String): EditText = EditText(this).apply {
        this.hint = hint
        setText(value)
        textSize = 15f
        singleLine = true
        setPadding(0, 8, 0, 8)
    }

    private fun sectionTitle(value: String) = TextView(this).apply {
        text = value
        textSize = 19f
        setPadding(0, 20, 0, 8)
    }

    private fun actionButton(label: String, action: () -> Unit) = Button(this).apply {
        text = label
        setOnClickListener { action() }
    }

    private fun showStatus(message: String) {
        if (::status.isInitialized) status.text = message
    }

    private fun runAsync(startMessage: String, action: () -> String) {
        showStatus(startMessage)
        Thread {
            try {
                val result = action()
                runOnUiThread { showStatus(result) }
            } catch (error: Exception) {
                runOnUiThread { showStatus(error.message ?: "Request failed.") }
            }
        }.start()
    }

    private fun scheduleSync() {
        val constraints = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
        val work = PeriodicWorkRequestBuilder<SmsSyncWorker>(15, TimeUnit.MINUTES)
            .setConstraints(constraints).build()
        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
            "finance-sms-sync", ExistingPeriodicWorkPolicy.UPDATE, work
        )
    }

    private fun hasPermissions(): Boolean =
        permissions.all { checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }

    private fun scanInbox() {
        if (!hasPermissions()) return
        val projection = arrayOf(Telephony.Sms._ID, Telephony.Sms.ADDRESS, Telephony.Sms.BODY, Telephony.Sms.DATE)
        val cursor: Cursor? = contentResolver.query(
            Telephony.Sms.Inbox.CONTENT_URI, projection, null, null,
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
            content.addView(TextView(this).apply { text = "No transaction alerts detected yet."; textSize = 14f })
            return
        }
        events.forEach { event ->
            content.addView(TextView(this).apply {
                val amount = "₹" + "%.2f".format(event.amountPaise / 100.0)
                val account = event.accountLast4?.let { " · ••$it" } ?: ""
                val merchant = event.merchant?.let { " · $it" } ?: ""
                val date = DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(Date(event.occurredAtMillis))
                text = "${event.direction.uppercase()}  $amount$account$merchant\n${event.senderHint} · $date · ${event.confidence} confidence"
                textSize = 14f
                setPadding(0, 12, 0, 12)
            })
            content.addView(TextView(this).apply { text = "────────────────────────"; gravity = Gravity.CENTER })
        }
    }
}
