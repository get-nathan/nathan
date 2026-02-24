package com.n8n.mobile

import android.util.Log
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL

private const val TAG = "N8nWidgetFetcher"
private const val WIDGET_USER_AGENT = "Mozilla/5.0 (Linux; Android) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36"

enum class HTTPMethod(val value: String) {
    GET("GET"),
    POST("POST"),
    PUT("PUT"),
    PATCH("PATCH"),
    DELETE("DELETE")
}

data class FetchParams(
    val method: HTTPMethod,
    val url: String,
    val connection: Connection,
    val body: String? = null
)

suspend fun fetch(params: FetchParams): ByteArray = withContext(Dispatchers.IO) {
    val baseUrl = params.connection.url?.trimEnd('/') ?: ""

    val fullUrlString = if (params.url.startsWith("http")) {
        params.url
    } else {
        val cleanPath = if (params.url.startsWith("/")) params.url else "/${params.url}"
        "$baseUrl$cleanPath"
    }

    Log.d(TAG, "Constructed full URL: $fullUrlString")

    val url = URL(fullUrlString)
    val connection = (url.openConnection() as HttpURLConnection).apply {
        requestMethod = params.method.value
        setRequestProperty("Accept", "application/json")
        setRequestProperty("Content-Type", "application/json")
        setRequestProperty("User-Agent", WIDGET_USER_AGENT)

        val token = params.connection.authToken ?: ""
        if (token.isNotEmpty()) {
            setRequestProperty("X-N8N-API-KEY", token)
            setRequestProperty("Cookie", "n8n-auth=$token")
        }

        val browserId = params.connection.browserId ?: ""
        if (browserId.isNotEmpty()) {
            setRequestProperty("browser-id", browserId)
        }

        connectTimeout = 20000
        readTimeout = 20000
    }

    try {
        connection.connect()
        val responseCode = connection.responseCode
        Log.d(TAG, "HTTP status=$responseCode")

        if (responseCode !in 200..299) {
            val errorMsg = connection.errorStream?.bufferedReader()?.use { it.readText() }
                ?: "HTTP Error: $responseCode"
            Log.e(TAG, "HTTP error: $errorMsg")
            throw Exception("HTTP Error: $responseCode. $errorMsg")
        }

        connection.inputStream.use { input ->
            val buffer = ByteArrayOutputStream()
            val data = ByteArray(1024)
            var nRead: Int
            while (input.read(data, 0, data.size).also { nRead = it } != -1) {
                buffer.write(data, 0, nRead)
            }
            buffer.toByteArray()
        }
    } finally {
        connection.disconnect()
    }
}

suspend inline fun <reified T> httpRequest(params: FetchParams): T {
    val data = fetch(params)
    val json = String(data, Charsets.UTF_8)
    val type = object : TypeToken<T>() {}.type
    return Gson().fromJson(json, type)
}
