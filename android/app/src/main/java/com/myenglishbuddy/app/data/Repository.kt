package com.myenglishbuddy.app.data

import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonObject
import java.io.File
import java.net.URLEncoder

/** All calls to the backend in one place. */
class Repository(private val api: ApiClient, private val session: SessionStore) {

    // ---------- Auth (Neon Managed Better Auth, proxied by the backend under /api/auth) ----------
    // The session is set as cookies by these calls; SessionStore keeps them.

    suspend fun sendEmailCode(email: String) {
        api.post("/api/auth/email-otp/send-verification-otp", buildJsonObject {
            put("email", email.trim().lowercase()); put("type", "sign-in")
        }.toString())
    }

    suspend fun verifyEmailCode(email: String, otp: String) {
        api.post("/api/auth/sign-in/email-otp", buildJsonObject {
            put("email", email.trim().lowercase()); put("otp", otp.trim())
        }.toString())
    }

    /**
     * The app gets the Google ID token with Credential Manager and Neon Auth verifies it.
     * Needs your own Google OAuth client configured in Neon console > Auth.
     */
    suspend fun signInWithGoogleIdToken(idToken: String) {
        api.post("/api/auth/sign-in/social", buildJsonObject {
            put("provider", "google")
            putJsonObject("idToken") { put("token", idToken) }
        }.toString())
    }

    suspend fun signOut() {
        runCatching { api.post("/api/auth/sign-out") }
        session.clear()
    }

    suspend fun deleteAccount() {
        api.delete("/api/v1/me")
        session.clear()
    }

    // ---------- Learner ----------

    /** Public: active streams and pricing (works before sign-in). */
    suspend fun catalog(): CatalogResponse = json.decodeFromString(api.get("/api/v1/catalog"))

    suspend fun me(): MeResponse = json.decodeFromString(api.get("/api/v1/me"))

    suspend fun updateProfile(streamId: String? = null, name: String? = null, dailyGoal: Int? = null) {
        val body: JsonObject = buildJsonObject {
            streamId?.let { put("streamId", it) }
            name?.let { put("name", it) }
            dailyGoal?.let { put("dailyGoal", it) }
        }
        api.patch("/api/v1/me", body.toString())
    }

    suspend fun home(): HomeResponse = json.decodeFromString(api.get("/api/v1/home"))

    suspend fun progress(): ProgressResponse = json.decodeFromString(api.get("/api/v1/progress"))

    suspend fun wordAudio(word: String): String =
        json.decodeFromString<WordAudioResponse>(api.get("/api/v1/words/audio?word=" + URLEncoder.encode(word, "UTF-8"))).url

    suspend fun track(name: String) {
        runCatching {
            api.post("/api/v1/events", buildJsonObject {
                put("events", buildJsonArray { add(buildJsonObject { put("name", name) }) })
            }.toString())
        }
    }

    // ---------- Reading ----------

    suspend fun passage(level: Int): PassageResponse = json.decodeFromString(api.get("/api/v1/reading/$level"))

    suspend fun startReading(level: Int): String =
        json.decodeFromString<StartAttemptResponse>(api.post("/api/v1/reading/attempts", buildJsonObject { put("level", level) }.toString())).attemptId

    suspend fun scoreParagraph(attemptId: String, index: Int, wav: File): ParagraphResult =
        json.decodeFromString<ParagraphScoreResponse>(api.upload("/api/v1/reading/attempts/$attemptId/paragraphs/$index", wav)).paragraph

    suspend fun completeReading(attemptId: String): ReadingResult =
        json.decodeFromString(api.post("/api/v1/reading/attempts/$attemptId/complete"))

    // ---------- Speaking ----------

    suspend fun speakingLevels(): SpeakingLevelsResponse = json.decodeFromString(api.get("/api/v1/speaking"))

    suspend fun speakingTask(level: Int): SpeakingTaskResponse = json.decodeFromString(api.get("/api/v1/speaking/$level"))

    suspend fun submitSpeaking(level: Int, prompt: String, wav: File, durationSec: Double): SpeakingResult =
        json.decodeFromString(
            api.upload("/api/v1/speaking/$level/attempts", wav, mapOf("prompt" to prompt, "durationSec" to "%.1f".format(durationSec)))
        )
}
