package com.myenglishbuddy.app.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.asRequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.File
import java.io.IOException
import java.util.concurrent.TimeUnit

/** A friendly error the UI can show directly. */
class ApiException(message: String, val code: String = "error", val status: Int? = null) : Exception(message)

val json = Json {
    ignoreUnknownKeys = true
    explicitNulls = false
    coerceInputValues = true
}

/**
 * HTTP client for the Next.js backend. The Neon Auth session lives in cookies, which
 * [SessionStore] saves and sends back on every request.
 */
class ApiClient(private val baseUrl: String, private val session: SessionStore, private val onUnauthorized: () -> Unit) {
    private val http = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(70, TimeUnit.SECONDS)
        .writeTimeout(70, TimeUnit.SECONDS)
        .cookieJar(session)
        .addInterceptor { chain -> chain.proceed(chain.request().newBuilder().header("Accept", "application/json").build()) }
        .build()

    private val jsonType = "application/json".toMediaType()

    suspend fun get(path: String): String = send(Request.Builder().url(baseUrl + path).get().build())

    suspend fun post(path: String, body: String = "{}"): String =
        send(Request.Builder().url(baseUrl + path).post(body.toRequestBody(jsonType)).build())

    suspend fun patch(path: String, body: String): String =
        send(Request.Builder().url(baseUrl + path).patch(body.toRequestBody(jsonType)).build())

    suspend fun delete(path: String): String = send(Request.Builder().url(baseUrl + path).delete().build())

    /** Uploads a WAV recording as multipart field "audio", with extra text fields. */
    suspend fun upload(path: String, file: File, fields: Map<String, String> = emptyMap()): String {
        val body: RequestBody = MultipartBody.Builder().setType(MultipartBody.FORM).apply {
            fields.forEach { (k, v) -> addFormDataPart(k, v) }
            addFormDataPart("audio", "recording.wav", file.asRequestBody("audio/wav".toMediaType()))
        }.build()
        return send(Request.Builder().url(baseUrl + path).post(body).build())
    }

    private suspend fun send(request: Request): String = withContext(Dispatchers.IO) {
        try {
            http.newCall(request).execute().use { res ->
                val text = res.body?.string().orEmpty()
                if (res.isSuccessful) return@withContext text
                if (res.code == 401) onUnauthorized()
                val err = runCatching { json.decodeFromString<ErrorResponse>(text) }.getOrNull()
                throw ApiException(
                    err?.message ?: "Something went wrong. Please try again.",
                    err?.error ?: err?.code ?: "error",
                    res.code,
                )
            }
        } catch (e: IOException) {
            throw ApiException("Can't reach the server. Check your internet and try again.", "offline")
        }
    }
}
