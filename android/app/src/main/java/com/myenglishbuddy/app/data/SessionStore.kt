package com.myenglishbuddy.app.data

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer
import okhttp3.Cookie
import okhttp3.CookieJar
import okhttp3.HttpUrl

@Serializable
private data class StoredCookie(val name: String, val value: String, val expiresAt: Long)

/**
 * Keeps the Neon Auth session cookies (`__Secure-neon-auth.*`) in encrypted storage and
 * sends them back to the backend. The app talks to a single backend host, so cookies are
 * matched by name only. The Secure flag is ignored so local http testing (10.0.2.2) works.
 */
class SessionStore(context: Context) : CookieJar {
    private val prefs: SharedPreferences = EncryptedSharedPreferences.create(
        context,
        "meb_session",
        MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
    )
    private val serializer = ListSerializer(StoredCookie.serializer())
    private val cookies: MutableMap<String, StoredCookie> = runCatching {
        json.decodeFromString(serializer, prefs.getString(KEY, "[]") ?: "[]").associateBy { it.name }.toMutableMap()
    }.getOrElse { mutableMapOf() }

    val hasSession: Boolean
        @Synchronized get() = cookies[SESSION_COOKIE]?.let { it.expiresAt > System.currentTimeMillis() } == true

    @Synchronized
    fun clear() {
        cookies.clear()
        persist()
    }

    @Synchronized
    override fun saveFromResponse(url: HttpUrl, cookies: List<Cookie>) {
        val now = System.currentTimeMillis()
        for (c in cookies) {
            if (c.expiresAt <= now || c.value.isEmpty()) this.cookies.remove(c.name)
            else this.cookies[c.name] = StoredCookie(c.name, c.value, c.expiresAt)
        }
        persist()
    }

    @Synchronized
    override fun loadForRequest(url: HttpUrl): List<Cookie> {
        val now = System.currentTimeMillis()
        return cookies.values.filter { it.expiresAt > now }.map {
            Cookie.Builder().name(it.name).value(it.value).hostOnlyDomain(url.host).path("/").build()
        }
    }

    private fun persist() {
        prefs.edit().putString(KEY, json.encodeToString(serializer, cookies.values.toList())).apply()
    }

    private companion object {
        const val KEY = "cookies"
        const val SESSION_COOKIE = "__Secure-neon-auth.session_token"
    }
}
