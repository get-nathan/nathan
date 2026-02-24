package com.n8n.mobile

import android.content.Context
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.math.abs

fun formatCompactCount(value: Int): String {
    val absValue = abs(value)
    val sign = if (value < 0) "-" else ""

    val formatter = NumberFormat.getNumberInstance(Locale.US).apply {
        minimumFractionDigits = 0
        maximumFractionDigits = 1
        isGroupingUsed = false
    }

    val (scaled, suffix) = when {
        absValue >= 1_000_000_000 -> Pair(absValue / 1_000_000_000.0, "B")
        absValue >= 1_000_000 -> Pair(absValue / 1_000_000.0, "M")
        absValue >= 1_000 -> Pair(absValue / 1_000.0, "K")
        else -> return value.toString()
    }

    val numberString = formatter.format(scaled)
    return "$sign$numberString$suffix"
}

fun getAppDeepLink(context: Context, connectionId: String?, path: String): String {
    if (connectionId == null) {
        return "n8n://"
    }

    val prefs = context.getSharedPreferences(APP_GROUP_NAME, Context.MODE_PRIVATE)
    val isSubscribed = prefs.getBoolean(IS_SUBSCRIBED_KEY, false)

    return if (isSubscribed) {
        val separator = if (path.contains("?")) "&" else "?"
        "n8n://$path${separator}_widgetConnectionId=$connectionId"
    } else {
        "n8n://?showPaywall=1"
    }
}

fun formatRelativeTime(isoDateString: String?): String? {
    if (isoDateString == null) return null

    val formats = listOf(
        "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
        "yyyy-MM-dd'T'HH:mm:ss'Z'",
        "yyyy-MM-dd'T'HH:mm:ss.SSSXXX",
        "yyyy-MM-dd'T'HH:mm:ssXXX"
    )

    var date: Date? = null
    for (format in formats) {
        try {
            val sdf = SimpleDateFormat(format, Locale.US)
            sdf.timeZone = TimeZone.getTimeZone("UTC")
            date = sdf.parse(isoDateString)
            if (date != null) break
        } catch (_: Exception) {}
    }

    if (date == null) return null

    val now = System.currentTimeMillis()
    val interval = (now - date.time) / 1000

    return when {
        interval < 60 -> "just now"
        interval < 3600 -> "${(interval / 60).toInt()}m ago"
        interval < 86400 -> "${(interval / 3600).toInt()}h ago"
        interval < 604800 -> "${(interval / 86400).toInt()}d ago"
        else -> "${(interval / 604800).toInt()}w ago"
    }
}

fun statusColor(status: String?): String {
    return when (status) {
        "success" -> "success"
        "error", "crashed" -> "danger"
        "running", "waiting", "new" -> "warning"
        else -> "textMuted"
    }
}

fun statusLabel(status: String?): String {
    return when (status) {
        "success" -> "Success"
        "error" -> "Error"
        "crashed" -> "Crashed"
        "running" -> "Running"
        "waiting" -> "Waiting"
        else -> "—"
    }
}
