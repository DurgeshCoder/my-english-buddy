package com.myenglishbuddy.app.data

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

// JSON models for the backend's /api/v1 responses (see backend/README.md).

enum class LevelState { PASSED, CURRENT, LOCKED_ORDER, LOCKED_PAYMENT }

fun levelState(s: String?): LevelState = when (s) {
    "passed" -> LevelState.PASSED
    "current" -> LevelState.CURRENT
    "locked_payment" -> LevelState.LOCKED_PAYMENT
    else -> LevelState.LOCKED_ORDER
}

@Serializable
data class UserDto(
    val id: String,
    val name: String = "",
    val email: String? = null,
    val image: String? = null,
    val isGuest: Boolean = false,
)

@Serializable
data class ProfileDto(
    val streamId: String? = null,
    val uiLanguage: String = "en",
    val xp: Int = 0,
    val streakCount: Int = 0,
    val dailyGoal: Int = 2,
)

@Serializable
data class MeResponse(val user: UserDto, val profile: ProfileDto)

/** A study stream; the list is managed in the admin dashboard. */
@Serializable
data class StreamDto(
    val id: String,
    val name: String,
    val description: String = "",
    val accentColor: String = "#5B4BF5",
    val icon: String = "book",
    val sortOrder: Int = 0,
)

@Serializable
data class Pricing(val freeLevels: Int = 3, val levelPriceInr: Int = 21, val monthlyPriceInr: Int = 99)

@Serializable
data class CatalogResponse(val streams: List<StreamDto> = emptyList(), val pricing: Pricing = Pricing())

@Serializable
data class PassagePreview(
    val title: String,
    val sample: String,
    val paragraphs: Int,
    val words: Int,
    val wordsPerSentence: Int,
)

@Serializable
data class HomeLevel(
    val level: Int,
    val name: String,
    val profile: String,
    val threshold: Int,
    @SerialName("state") val stateRaw: String,
    val bestScore: Double? = null,
    val attempts: Int = 0,
    val passage: PassagePreview? = null,
) {
    val state get() = levelState(stateRaw)
}

@Serializable
data class Today(val reading: Int = 0, val speaking: Int = 0, val goal: Int = 2)

@Serializable
data class HomeResponse(
    val profile: ProfileDto,
    val readingCurrentLevel: Int = 1,
    val speakingCurrentLevel: Int = 1,
    val levelsPassed: Int = 0,
    val today: Today = Today(),
    val levels: List<HomeLevel> = emptyList(),
    val streams: List<StreamDto> = emptyList(),
    val pricing: Pricing? = null,
)

@Serializable
data class PassageWord(val text: String, val main: Boolean)

@Serializable
data class WordTiming(val word: String = "", val offsetMs: Long, val durationMs: Long)

@Serializable
data class ParagraphAudio(val url: String, val timings: List<WordTiming> = emptyList())

@Serializable
data class PassageDto(
    val id: String,
    val title: String,
    val streamId: String,
    val level: Int,
    val levelName: String,
    val paragraphs: List<List<PassageWord>>,
    val wordCount: Int,
    val mainWordCount: Int,
    val mainWords: List<String> = emptyList(),
    val audio: List<ParagraphAudio>? = null,
)

@Serializable
data class PassageResponse(
    val passage: PassageDto,
    val threshold: Int,
    val bestScore: Double? = null,
    val passed: Boolean = false,
    val attempts: Int = 0,
)

@Serializable
data class StartAttemptResponse(val attemptId: String, val paragraphs: Int)

@Serializable
data class ScoredWord(val text: String, val main: Boolean, val correct: Boolean)

@Serializable
data class ParagraphResult(
    val index: Int,
    val words: List<ScoredWord>,
    val mainTotal: Int,
    val mainCorrect: Int,
)

@Serializable
data class ParagraphScoreResponse(val paragraph: ParagraphResult)

@Serializable
data class NextLevel(val level: Int, val state: String)

@Serializable
data class ReadingResult(
    val accuracy: Double,
    val threshold: Int,
    val passed: Boolean,
    val newlyPassed: Boolean,
    val mainTotal: Int,
    val mainCorrect: Int,
    val redWords: List<String> = emptyList(),
    val xpEarned: Int = 0,
    val streak: Int = 0,
    val nextLevel: NextLevel? = null,
)

@Serializable
data class SpeakingLevel(
    val level: Int,
    val name: String,
    val phase: Int = 1,
    val stimulusType: String,
    val languageMode: String,
    val accuracyTarget: Int,
    val englishTarget: Int,
    @SerialName("state") val stateRaw: String,
    val bestScore: Double? = null,
    val bestEnglishRatio: Double? = null,
) {
    val state get() = levelState(stateRaw)
}

@Serializable
data class SpeakingLevelsResponse(val currentLevel: Int, val levels: List<SpeakingLevel>)

@Serializable
data class SpeakingTaskDto(
    val level: Int,
    val name: String,
    val title: String,
    val stimulusType: String,
    val mediaUrl: String? = null,
    val mediaCaption: String? = null,
    val coachPrompt: String,
    val goal: String,
    val prompts: List<String>,
    val languageMode: String,
    val accuracyTarget: Int,
    val englishTarget: Int,
    val requiredResponses: Int = 1,
    val phase: Int = 1,
) {
    val bilingual get() = languageMode == "bilingual"
}

@Serializable
data class SpeakingProgress(
    val bestScore: Double? = null,
    val bestEnglishRatio: Double? = null,
    val goodResponses: Int = 0,
    val requiredResponses: Int = 1,
    val attempts: Int = 0,
)

@Serializable
data class SpeakingTaskResponse(
    val task: SpeakingTaskDto,
    @SerialName("state") val stateRaw: String,
    val progress: SpeakingProgress,
)

@Serializable
data class SpeakingResult(
    val transcript: String,
    val answerAccuracy: Int,
    val englishRatio: Int,
    val accuracyTarget: Int,
    val englishTarget: Int,
    val goodResponse: Boolean,
    val goodResponses: Int,
    val requiredResponses: Int,
    val passed: Boolean,
    val newlyPassed: Boolean,
    val tips: List<String> = emptyList(),
    val followUps: List<String> = emptyList(),
    val xpEarned: Int = 0,
    val streak: Int = 0,
)

@Serializable
data class ProgressProfile(val xp: Int = 0, val streak: Int = 0, val streamId: String? = null)

@Serializable
data class ProgressTiles(
    val currentLevel: Int = 1,
    val currentThreshold: Int = 60,
    val meanAccuracy: Double? = null,
    val levelsPassed: Int = 0,
    val wordsMastered: Int = 0,
)

@Serializable
data class ReadingLevelRow(
    val level: Int,
    val threshold: Int,
    val bestScore: Double? = null,
    @SerialName("state") val stateRaw: String,
) {
    val state get() = levelState(stateRaw)
}

@Serializable
data class SpeakingLevelRow(
    val level: Int,
    val bestScore: Double? = null,
    val bestEnglishRatio: Double? = null,
    @SerialName("state") val stateRaw: String,
) {
    val state get() = levelState(stateRaw)
}

@Serializable
data class RedWord(val word: String, val count: Int)

@Serializable
data class RecentAttempt(
    val level: Int,
    val title: String,
    val words: Int = 0,
    val accuracy: Double? = null,
    val passed: Boolean = false,
    val redWordCount: Int = 0,
)

@Serializable
data class ProgressResponse(
    val profile: ProgressProfile,
    val tiles: ProgressTiles,
    val readingByLevel: List<ReadingLevelRow> = emptyList(),
    val speakingByLevel: List<SpeakingLevelRow> = emptyList(),
    val speakingCurrentLevel: Int = 1,
    val recurringRedWords: List<RedWord> = emptyList(),
    val recentAttempts: List<RecentAttempt> = emptyList(),
)

@Serializable
data class WordAudioResponse(val url: String)

@Serializable
data class TokenResponse(val token: String? = null)

@Serializable
data class ErrorResponse(val error: String? = null, val code: String? = null, val message: String? = null)
