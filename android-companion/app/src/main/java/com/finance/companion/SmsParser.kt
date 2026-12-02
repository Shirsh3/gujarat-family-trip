package com.finance.companion

import java.util.Locale

data class ParsedSmsTransaction(
    val senderHint: String,
    val amountPaise: Long,
    val direction: String,
    val accountLast4: String?,
    val merchant: String?,
    val occurredAtMillis: Long,
    val confidence: String
)

object SmsParser {
    private val amountPatterns = listOf(
        Regex("""(?:INR|Rs\.?|₹)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)""", RegexOption.IGNORE_CASE),
        Regex("""(?:debited|credited|spent|received|withdrawn)\s+(?:by|with|of)?\s*(?:INR|Rs\.?|₹)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)""", RegexOption.IGNORE_CASE)
    )
    private val accountPattern = Regex("""(?:a/c|acct|account|card|ending|xx|\*{2,})\s*(?:no\.?\s*)?(?:x{1,}|\*{1,})?([0-9]{4})\b""", RegexOption.IGNORE_CASE)
    private val merchantPattern = Regex("""\b(?:at|to|towards|for)\s+([A-Za-z0-9 .&_-]{2,48}?)(?=\s+(?:on|ref|upi|txn|transaction|avl|available|bal|balance)\b|[.,;]|$)""", RegexOption.IGNORE_CASE)

    fun parse(sender: String?, body: String, timestamp: Long): ParsedSmsTransaction? {
        if (body.length > 4000) return null
        val lower = body.lowercase(Locale.ROOT)
        val debit = Regex("""\b(debited|spent|purchase|withdrawn|paid|sent|used)\b""").containsMatchIn(lower)
        val credit = Regex("""\b(credited|received|deposited|refund|reversed)\b""").containsMatchIn(lower)
        if (debit == credit) return null

        val amountMatch = amountPatterns.firstNotNullOfOrNull { it.find(body) } ?: return null
        val amount = amountMatch.groupValues[1].replace(",", "").toBigDecimalOrNull() ?: return null
        if (amount <= java.math.BigDecimal.ZERO || amount > java.math.BigDecimal("1000000000")) return null
        val paise = amount.movePointRight(2).setScale(0, java.math.RoundingMode.HALF_UP).longValueExact()

        val rawSender = (sender ?: "").uppercase(Locale.ROOT).filter { it.isLetterOrDigit() }\n        // Never persist a numeric sender/phone number as a sender identifier.\n        val senderHint = rawSender.takeIf { it.any(Char::isLetter) && it.length in 2..16 } ?: "UNKNOWN"
        val last4 = accountPattern.find(body)?.groupValues?.getOrNull(1)
        val merchant = merchantPattern.find(body)?.groupValues?.getOrNull(1)?.trim()?.takeIf { it.isNotBlank() }
        val confidence = when {
            last4 != null && merchant != null -> "high"
            last4 != null || merchant != null -> "medium"
            else -> "low"
        }
        return ParsedSmsTransaction(
            senderHint = senderHint,
            amountPaise = paise,
            direction = if (debit) "debit" else "credit",
            accountLast4 = last4,
            merchant = merchant,
            occurredAtMillis = timestamp,
            confidence = confidence
        )
    }
}
