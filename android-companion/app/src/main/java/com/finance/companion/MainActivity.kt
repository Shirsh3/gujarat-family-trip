package com.finance.companion

import android.Manifest
import android.app.Activity
import android.app.AlertDialog
import android.content.pm.PackageManager
import android.database.Cursor
import android.os.Bundle
import android.provider.Telephony
import android.text.InputType
import android.view.Gravity
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Spinner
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
    private lateinit var serverReview: LinearLayout
    private lateinit var ledgerView: LinearLayout
    private lateinit var status: TextView
    private lateinit var baseUrl: EditText
    private lateinit var displayName: EditText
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
        displayName = field("Your name", "")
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
                FinanceApi.logout(this)
                FinanceApi.login(this, address, secret)
                FinanceApi.registerDevice(this)
                scheduleSync()
                "Phone paired. SMS candidates can now sync securely."
            }
        })
        page.addView(actionButton("Create account and pair this phone") {
            FinanceApi.saveBaseUrl(this, baseUrl.text.toString())
            val name = displayName.text.toString().trim()
            val address = email.text.toString().trim()
            val secret = password.text.toString()
            if (name.isBlank() || address.isBlank() || secret.isBlank()) {
                showStatus("Enter your name, email and password.")
            } else runAsync("Creating Finance account and pairing this phone…") {
                FinanceApi.logout(this)
                FinanceApi.register(this, address, name, secret)
                FinanceApi.registerDevice(this)
                scheduleSync()
                "Account created. This phone is paired."
            }
        })
        page.addView(actionButton("Refresh account overview") {
            FinanceApi.saveBaseUrl(this, baseUrl.text.toString())
            runAsync("Loading your Finance ledger…") {
                val data = FinanceApi.bootstrap(this)
                val accounts = data.optJSONArray("accounts")?.length() ?: 0
                val transactions = data.optJSONArray("transactions")?.length() ?: 0
                runOnUiThread { renderServerEvents(data); renderLedger(data) }
                "Connected. $accounts accounts · $transactions transactions."
            }
        })
        page.addView(actionButton("Add account or card") { createAccountDialog() })
        page.addView(actionButton("Add transaction") { createTransactionDialog() })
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
        page.addView(sectionTitle("Accounts and recent transactions"))
        ledgerView = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        page.addView(ledgerView)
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
        page.addView(sectionTitle("Finance review inbox"))
        serverReview = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        page.addView(serverReview)
        root.addView(scroll, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(root)
        showEvents()
    }

    private fun field(hint: String, value: String): EditText = EditText(this).apply {
        this.hint = hint
        setText(value)
        textSize = 15f
        setSingleLine(true)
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



    private fun renderLedger(data: org.json.JSONObject) {
        if (!::ledgerView.isInitialized) return
        ledgerView.removeAllViews()
        val accounts = data.optJSONArray("accounts")
        val transactions = data.optJSONArray("transactions")
        if (accounts == null || accounts.length() == 0) {
            ledgerView.addView(TextView(this).apply { text = "No accounts yet. Add a bank account, card, wallet or cash account."; textSize = 14f })
        } else {
            for (i in 0 until accounts.length()) {
                val a = accounts.optJSONObject(i) ?: continue
                ledgerView.addView(TextView(this).apply {
                    text = a.optString("institution") + " · " + a.optString("name") + " (" + a.optString("account_type").replace("_", " ") + ")"
                    textSize = 14f; setPadding(0, 8, 0, 8)
                })
            }
        }
        ledgerView.addView(sectionTitle("Recent activity"))
        if (transactions == null || transactions.length() == 0) {
            ledgerView.addView(TextView(this).apply { text = "No transactions recorded."; textSize = 14f })
        } else {
            for (i in 0 until minOf(transactions.length(), 15)) {
                val t = transactions.optJSONObject(i) ?: continue
                ledgerView.addView(TextView(this).apply {
                    text = t.optString("transaction_date") + " · " + t.optString("merchant", "Transaction") +
                        "\n₹" + "%.2f".format(t.optLong("amount_paise") / 100.0) + " · " +
                        t.optString("transaction_type").replace("_", " ") + " · " + t.optString("account_name")
                    textSize = 13f; setPadding(0, 8, 0, 8)
                })
            }
        }
    }

    private fun createAccountDialog() {
        val form = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(24, 8, 24, 0) }
        val institution = field("Institution or provider", "")
        val name = field("Account nickname", "")
        val opening = field("Opening balance in ₹", "0")
        opening.inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_DECIMAL or InputType.TYPE_NUMBER_FLAG_SIGNED
        val types = arrayOf("savings", "current", "credit_card", "overdraft", "wallet", "cash", "investment")
        val type = Spinner(this).apply { adapter = ArrayAdapter(this@MainActivity, android.R.layout.simple_spinner_dropdown_item, types) }
        form.addView(institution); form.addView(name); form.addView(type); form.addView(opening)
        val dialog = AlertDialog.Builder(this).setTitle("Add account or card").setView(form).setNegativeButton("Cancel", null).setPositiveButton("Save", null).create()
        dialog.setOnShowListener {
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                val provider = institution.text.toString().trim()
                val nickname = name.text.toString().trim()
                val balance = opening.text.toString().toBigDecimalOrNull()
                if (provider.isBlank() || nickname.isBlank() || balance == null) {
                    showStatus("Enter a provider, nickname and valid opening balance."); return@setOnClickListener
                }
                dialog.dismiss()
                runAsync("Saving account…") {
                    FinanceApi.createAccount(this, provider, nickname, type.selectedItem.toString(), balance.movePointRight(2).toLong())
                    val fresh = FinanceApi.bootstrap(this)
                    runOnUiThread { renderLedger(fresh); renderServerEvents(fresh) }
                    "Account added."
                }
            }
        }
        dialog.show()
    }

    private fun createTransactionDialog() {
        runAsync("Loading accounts…") {
            val data = FinanceApi.bootstrap(this)
            val accounts = data.optJSONArray("accounts")
            if (accounts == null || accounts.length() == 0) throw IllegalStateException("Add an account before recording a transaction.")
            runOnUiThread {
                val form = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(24, 8, 24, 0) }
                val amount = field("Amount in ₹", "")
                amount.inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_DECIMAL
                val merchant = field("Merchant or description", "")
                val date = field("Date (YYYY-MM-DD)", java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(Date()))
                val types = arrayOf("expense", "income", "investment", "transfer_in", "transfer_out", "card_purchase", "card_payment", "refund")
                val type = Spinner(this).apply { adapter = ArrayAdapter(this@MainActivity, android.R.layout.simple_spinner_dropdown_item, types) }
                val labels = (0 until accounts.length()).mapNotNull { i -> accounts.optJSONObject(i)?.let { it.optString("institution") + " · " + it.optString("name") } }
                val account = Spinner(this).apply { adapter = ArrayAdapter(this@MainActivity, android.R.layout.simple_spinner_dropdown_item, labels) }
                form.addView(amount); form.addView(type); form.addView(account); form.addView(date); form.addView(merchant)
                val dialog = AlertDialog.Builder(this).setTitle("Add transaction").setView(form).setNegativeButton("Cancel", null).setPositiveButton("Save", null).create()
                dialog.setOnShowListener {
                    dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                        val value = amount.text.toString().toBigDecimalOrNull()
                        val day = date.text.toString()
                        if (value == null || value <= java.math.BigDecimal.ZERO || !day.matches(Regex("\\d{4}-\\d{2}-\\d{2}"))) {
                            showStatus("Enter a valid amount and date."); return@setOnClickListener
                        }
                        val accountId = accounts.optJSONObject(account.selectedItemPosition)?.optLong("id") ?: 0L
                        dialog.dismiss()
                        runAsync("Saving transaction…") {
                            FinanceApi.createTransaction(this, accountId, value.movePointRight(2).toLong(), type.selectedItem.toString(), day, merchant.text.toString())
                            val fresh = FinanceApi.bootstrap(this)
                            runOnUiThread { renderLedger(fresh); renderServerEvents(fresh) }
                            "Transaction saved."
                        }
                    }
                }
                dialog.show()
            }
            "Accounts loaded."
        }
    }

    private fun renderServerEvents(data: org.json.JSONObject) {
        if (!::serverReview.isInitialized) return
        serverReview.removeAllViews()
        val events = data.optJSONArray("smsEvents")
        val accounts = data.optJSONArray("accounts")
        val transactions = data.optJSONArray("transactions")
        if (events == null || events.length() == 0) {
            serverReview.addView(TextView(this).apply { text = "No pending SMS candidates."; textSize = 14f })
            return
        }
        for (i in 0 until events.length()) {
            val event = events.optJSONObject(i) ?: continue
            val id = event.optLong("id")
            val amount = "₹" + "%.2f".format(event.optLong("amount_paise") / 100.0)
            val detail = event.optString("direction").uppercase() + "  " + amount + " · " +
                event.optString("merchant", "Unknown merchant") + " · " + event.optString("transaction_date")
            val card = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(0, 12, 0, 12) }
            card.addView(TextView(this).apply { text = detail; textSize = 15f })
            card.addView(TextView(this).apply {
                val suffix = event.optString("account_last4")
                text = event.optString("sender_hint", "UNKNOWN") + " · " +
                    (if (suffix == "null" || suffix.isBlank()) "account unknown" else "••" + suffix) + " · Needs review"
                textSize = 12f
            })
            val actions = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
            if (event.optString("status") == "duplicate") {
                actions.addView(actionButton("Undo duplicate") {
                    runAsync("Restoring candidate…") {
                        FinanceApi.reviewSms(this, id, "needs_review")
                        val fresh = FinanceApi.bootstrap(this)
                        runOnUiThread { renderServerEvents(fresh) }
                        "Candidate restored for review."
                    }
                })
            } else {
                actions.addView(actionButton("Confirm") {
                    if (accounts == null || accounts.length() == 0) {
                        showStatus("Add an account in Finance Manager before confirming SMS alerts.")
                    } else {
                        val labels = (0 until accounts.length()).mapNotNull { index ->
                            accounts.optJSONObject(index)?.let { it.optString("institution") + " · " + it.optString("name") }
                        }.toTypedArray()
                        AlertDialog.Builder(this).setTitle("Choose the account").setItems(labels) { _, which ->
                            val accountId = accounts.optJSONObject(which)?.optLong("id") ?: return@setItems
                            runAsync("Confirming transaction…") {
                                FinanceApi.reviewSms(this, id, "confirmed", accountId)
                                val fresh = FinanceApi.bootstrap(this)
                                runOnUiThread { renderServerEvents(fresh) }
                                "SMS candidate added to your ledger."
                            }
                        }.setNegativeButton("Cancel", null).show()
                    }
                })
                actions.addView(actionButton("Duplicate") {
                    if (transactions == null || transactions.length() == 0) {
                        showStatus("There are no ledger transactions to match against.")
                    } else {
                        val labels = (0 until transactions.length()).mapNotNull { index ->
                            transactions.optJSONObject(index)?.let { row ->
                                "#" + row.optLong("id") + " · ₹" + "%.2f".format(row.optLong("amount_paise") / 100.0) + " · " + row.optString("transaction_date")
                            }
                        }.toTypedArray()
                        AlertDialog.Builder(this).setTitle("Select the original transaction").setItems(labels) { _, which ->
                            val transactionId = transactions.optJSONObject(which)?.optLong("id") ?: return@setItems
                            runAsync("Marking duplicate…") {
                                FinanceApi.reviewSms(this, id, "duplicate", transactionId = transactionId)
                                val fresh = FinanceApi.bootstrap(this)
                                runOnUiThread { renderServerEvents(fresh) }
                                "Duplicate linked. You can undo this decision."
                            }
                        }.setNegativeButton("Cancel", null).show()
                    }
                })
                actions.addView(actionButton("Ignore") {
                    runAsync("Ignoring candidate…") {
                        FinanceApi.reviewSms(this, id, "ignored")
                        val fresh = FinanceApi.bootstrap(this)
                        runOnUiThread { renderServerEvents(fresh) }
                        "Candidate ignored."
                    }
                })
            }
            card.addView(actions)
            serverReview.addView(card)
            serverReview.addView(TextView(this).apply { text = "────────────────────────"; gravity = Gravity.CENTER })
        }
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
