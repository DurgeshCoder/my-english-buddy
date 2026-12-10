package com.myenglishbuddy.app.ui.reading

import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.myenglishbuddy.app.AppContainer
import com.myenglishbuddy.app.audio.UrlPlayer
import com.myenglishbuddy.app.audio.WavRecorder
import com.myenglishbuddy.app.data.ParagraphResult
import com.myenglishbuddy.app.data.PassageResponse
import com.myenglishbuddy.app.data.ReadingResult
import com.myenglishbuddy.app.ui.components.UiState
import com.myenglishbuddy.app.ui.components.friendly
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

enum class ReadMode { IDLE, LISTENING, READING }

/** Reading Studio logic: AI read-aloud with karaoke highlight, per-paragraph recording and scoring. */
class ReadingViewModel(private val c: AppContainer, val level: Int) : ViewModel() {
    private val repo = c.repo
    private val player = UrlPlayer(c.appContext)
    private val wordPlayer = UrlPlayer(c.appContext)
    private val recorder = WavRecorder(c.appContext)
    private val wordUrls = mutableMapOf<String, String>()

    val state = MutableStateFlow<UiState<PassageResponse>>(UiState.Loading)
    val mode = MutableStateFlow(ReadMode.IDLE)
    val speed = MutableStateFlow(1f)
    val activeParagraph = MutableStateFlow(0)
    val karaokeWord = MutableStateFlow<Int?>(null)
    val recording = MutableStateFlow(false)
    val scoring = MutableStateFlow(false)
    val levels = mutableStateListOf<Float>().apply { repeat(24) { add(0f) } }
    val results = mutableStateMapOf<Int, ParagraphResult>()

    private val _messages = MutableSharedFlow<String>(extraBufferCapacity = 4)
    val messages = _messages.asSharedFlow()
    private val _finished = MutableSharedFlow<ReadingResult>(extraBufferCapacity = 1)
    val finished = _finished.asSharedFlow()

    private var attemptId: String? = null
    private var listenJob: Job? = null
    private var levelJob: Job? = null
    private var maxTimer: Job? = null
    private var recordStart = 0L

    init { load() }

    fun load() {
        viewModelScope.launch {
            state.value = UiState.Loading
            state.value = try { UiState.Data(repo.passage(level)) } catch (e: Exception) { UiState.Error(e.friendly()) }
        }
    }

    private val passage get() = (state.value as? UiState.Data)?.value?.passage

    fun selectParagraph(i: Int) { if (!recording.value && !scoring.value) activeParagraph.value = i }

    fun setSpeed(s: Float) { speed.value = s; player.setSpeed(s) }

    // ---------- Listen ----------

    fun toggleListen() {
        if (mode.value == ReadMode.LISTENING) { stopListening(); return }
        val p = passage ?: return
        val audio = p.audio
        if (audio.isNullOrEmpty()) { _messages.tryEmit("The AI voice for this passage is not ready yet. Try again in a minute."); return }
        mode.value = ReadMode.LISTENING
        listenJob = viewModelScope.launch {
            var i = activeParagraph.value
            while (i < audio.size && mode.value == ReadMode.LISTENING) {
                activeParagraph.value = i
                karaokeWord.value = null
                val timings = audio[i].timings
                val tokenCount = p.paragraphs[i].size
                val tracker = launch {
                    while (isActive) {
                        val ms = player.positionMs
                        var k = -1
                        for (t in timings.indices) { if (timings[t].offsetMs > ms) break; k = t }
                        if (k >= 0) {
                            // Azure may split hyphenated words, so map timing index to token index proportionally.
                            val idx = if (timings.size == tokenCount) k else (k * tokenCount / timings.size)
                            karaokeWord.value = idx.coerceIn(0, tokenCount - 1)
                        }
                        delay(50)
                    }
                }
                val ended = player.playToEnd(audio[i].url, speed.value)
                tracker.cancel()
                if (!ended) break
                i++
            }
            mode.value = ReadMode.IDLE
            karaokeWord.value = null
        }
    }

    private fun stopListening() {
        mode.value = ReadMode.IDLE
        listenJob?.cancel()
        player.stop()
        karaokeWord.value = null
    }

    // ---------- Read aloud ----------

    /** Call only after RECORD_AUDIO permission is granted. */
    fun toggleRecord() {
        if (recording.value) { stopAndScore(); return }
        viewModelScope.launch {
            try {
                if (mode.value == ReadMode.LISTENING) stopListening()
                if (attemptId == null) attemptId = repo.startReading(level)
                recorder.start()
                recordStart = System.currentTimeMillis()
                mode.value = ReadMode.READING
                recording.value = true
                levelJob = launch { recorder.level.collect { l -> levels.removeAt(0); levels.add(l) } }
                // The scoring service accepts up to about a minute per paragraph.
                maxTimer = launch { delay(55_000); stopAndScore() }
            } catch (e: Exception) {
                _messages.tryEmit(e.friendly())
            }
        }
    }

    private fun stopAndScore() {
        if (!recording.value) return
        recording.value = false
        maxTimer?.cancel()
        levelJob?.cancel()
        for (i in levels.indices) levels[i] = 0f
        viewModelScope.launch {
            val rec = try { recorder.stop() } catch (e: Exception) { _messages.tryEmit("Recording failed. Please try again."); null } ?: return@launch
            val (file, durationMs) = rec
            val id = attemptId
            val p = passage
            if (id == null || p == null) return@launch
            if (durationMs < 2000) { _messages.tryEmit("That was very short. Tap the mic and read the whole paragraph."); file.delete(); return@launch }
            scoring.value = true
            try {
                val index = activeParagraph.value
                results[index] = repo.scoreParagraph(id, index, file)
                if (index < p.paragraphs.size - 1) activeParagraph.value = index + 1
                if (results.size == p.paragraphs.size) {
                    val result = repo.completeReading(id)
                    c.lastReadingResult = result
                    c.authManager.dataChanged()
                    _finished.tryEmit(result)
                }
            } catch (e: Exception) {
                _messages.tryEmit(e.friendly())
            } finally {
                scoring.value = false
                file.delete()
            }
        }
    }

    fun playWord(raw: String) {
        val word = raw.lowercase().trim { !it.isLetterOrDigit() }
        if (word.isEmpty()) return
        viewModelScope.launch {
            try {
                val url = wordUrls[word] ?: repo.wordAudio(word).also { wordUrls[word] = it }
                wordPlayer.playOnce(url)
            } catch (e: Exception) { _messages.tryEmit(e.friendly()) }
        }
    }

    override fun onCleared() {
        recorder.stopQuietly()
        player.release()
        wordPlayer.release()
    }
}
