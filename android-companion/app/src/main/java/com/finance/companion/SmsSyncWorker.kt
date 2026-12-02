package com.finance.companion

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class SmsSyncWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        if (!FinanceApi.hasDeviceToken(applicationContext)) return@withContext Result.success()
        try {
            val events = SmsStore.all(applicationContext)
            if (events.isEmpty()) return@withContext Result.success()
            FinanceApi.syncSms(applicationContext, events)
            Result.success()
        } catch (_: Exception) { Result.retry() }
    }
}
