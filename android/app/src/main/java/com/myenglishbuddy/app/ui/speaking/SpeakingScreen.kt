package com.myenglishbuddy.app.ui.speaking

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Image
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Videocam
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.media3.common.MediaItem
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import coil.compose.AsyncImage
import com.myenglishbuddy.app.AppContainer
import com.myenglishbuddy.app.audio.WavRecorder
import com.myenglishbuddy.app.data.ApiException
import com.myenglishbuddy.app.data.LevelState
import com.myenglishbuddy.app.data.SpeakingLevel
import com.myenglishbuddy.app.data.SpeakingLevelsResponse
import com.myenglishbuddy.app.data.SpeakingResult
import com.myenglishbuddy.app.data.SpeakingTaskResponse
import com.myenglishbuddy.app.data.levelState
import com.myenglishbuddy.app.ui.components.Buddy
import com.myenglishbuddy.app.ui.components.BuddyMood
import com.myenglishbuddy.app.ui.components.Confetti
import com.myenglishbuddy.app.ui.components.ErrorView
import com.myenglishbuddy.app.ui.components.GoalBar
import com.myenglishbuddy.app.ui.components.LoadingView
import com.myenglishbuddy.app.ui.components.MicButton
import com.myenglishbuddy.app.ui.components.Pill
import com.myenglishbuddy.app.ui.components.UiState
import com.myenglishbuddy.app.ui.components.Waveform
import com.myenglishbuddy.app.ui.components.containerViewModel
import com.myenglishbuddy.app.ui.components.friendly
import com.myenglishbuddy.app.ui.home.UnlockSheet
import com.myenglishbuddy.app.ui.theme.AppColors
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.launch

class SpeakingViewModel(private val c: AppContainer) : ViewModel() {
    private val repo = c.repo
    private val recorder = WavRecorder(c.appContext)

    val levels = MutableStateFlow<UiState<SpeakingLevelsResponse>>(UiState.Loading)
    val selected = MutableStateFlow<Int?>(null)
    val task = MutableStateFlow<UiState<SpeakingTaskResponse>?>(null)
    val focusedPrompt = MutableStateFlow<String?>(null)
    val recording = MutableStateFlow(false)
    val scoring = MutableStateFlow(false)
    val result = MutableStateFlow<SpeakingResult?>(null)
    val wave = mutableStateListOf<Float>().apply { repeat(28) { add(0f) } }
    private val _messages = MutableSharedFlow<String>(extraBufferCapacity = 4)
    val messages = _messages.asSharedFlow()
    private val _passed = MutableSharedFlow<Unit>(extraBufferCapacity = 1)
    val passed = _passed.asSharedFlow()

    private var levelJob: Job? = null
    private var maxTimer: Job? = null
    private var startedAt = 0L

    init {
        viewModelScope.launch { c.authManager.dataVersion.collect { loadLevels() } }
    }

    fun loadLevels() {
        viewModelScope.launch {
            if (levels.value !is UiState.Data) levels.value = UiState.Loading
            levels.value = try {
                val res = repo.speakingLevels()
                if (res.levels.isEmpty()) throw ApiException("Speaking levels are not set up yet. Please try again later.")
                if (selected.value == null) select(res.currentLevel)
                UiState.Data(res)
            } catch (e: Exception) { UiState.Error(e.friendly()) }
        }
    }

    fun select(level: Int) {
        if (recording.value || scoring.value) return
        selected.value = level
        result.value = null
        focusedPrompt.value = null
        loadTask(level)
    }

    fun loadTask(level: Int) {
        viewModelScope.launch {
            task.value = UiState.Loading
            task.value = try {
                val t = repo.speakingTask(level)
                if (focusedPrompt.value == null) focusedPrompt.value = t.task.prompts.firstOrNull()
                UiState.Data(t)
            } catch (e: Exception) { UiState.Error(e.friendly()) }
        }
    }

    fun focus(prompt: String) { if (!recording.value && !scoring.value) focusedPrompt.value = prompt }

    fun speak(text: String) = c.speaker.say(text)

    /** Call only after RECORD_AUDIO permission is granted. */
    fun toggleRecord() {
        if (recording.value) { stopAndScore(); return }
        try {
            c.speaker.stop()
            recorder.start()
            startedAt = System.currentTimeMillis()
            recording.value = true
            result.value = null
            levelJob = viewModelScope.launch { recorder.level.collect { l -> wave.removeAt(0); wave.add(l) } }
            maxTimer = viewModelScope.launch { delay(90_000); stopAndScore() }
        } catch (e: Exception) { _messages.tryEmit(e.friendly()) }
    }

    private fun stopAndScore() {
        if (!recording.value) return
        recording.value = false
        maxTimer?.cancel(); levelJob?.cancel()
        for (i in wave.indices) wave[i] = 0f
        val level = selected.value ?: return
        viewModelScope.launch {
            val (file, durationMs) = try { recorder.stop() } catch (e: Exception) { _messages.tryEmit("Recording failed. Please try again."); null } ?: return@launch
            if (durationMs < 2000) { _messages.tryEmit("Speak for at least a few seconds, then tap stop."); file.delete(); return@launch }
            scoring.value = true
            try {
                val prompt = focusedPrompt.value ?: ""
                val r = repo.submitSpeaking(level, prompt, file, durationMs / 1000.0)
                result.value = r
                if (r.newlyPassed) _passed.tryEmit(Unit)
                c.authManager.dataChanged()
                loadTask(level)
            } catch (e: Exception) {
                _messages.tryEmit(e.friendly())
            } finally {
                scoring.value = false
                file.delete()
            }
        }
    }

    override fun onCleared() {
        recorder.stopQuietly()
        c.speaker.stop()
    }
}

private fun phaseLabel(phase: Int) = when (phase) {
    1 -> "Phase 1 · Comfort — English + Hindi"
    2 -> "Phase 2 · Bridge gate — 60% accuracy & 90% English"
    else -> "Phase 3 · Strictly English"
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SpeakingScreen() {
    val vm = containerViewModel { SpeakingViewModel(it) }
    val levels by vm.levels.collectAsState()
    val selected by vm.selected.collectAsState()
    val task by vm.task.collectAsState()
    val focused by vm.focusedPrompt.collectAsState()
    val recording by vm.recording.collectAsState()
    val scoring by vm.scoring.collectAsState()
    val result by vm.result.collectAsState()
    val snackbar = remember { SnackbarHostState() }
    val context = LocalContext.current
    val haptic = LocalHapticFeedback.current
    var confetti by remember { mutableIntStateOf(0) }
    var unlock by remember { mutableStateOf<Int?>(null) }

    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { if (it) vm.toggleRecord() }
    val onMic = {
        if (recording || ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) vm.toggleRecord()
        else permission.launch(Manifest.permission.RECORD_AUDIO)
    }
    LaunchedEffect(Unit) { vm.messages.collect { snackbar.showSnackbar(it) } }
    LaunchedEffect(Unit) { vm.passed.collect { haptic.performHapticFeedback(HapticFeedbackType.LongPress); confetti++ } }

    Box(Modifier.fillMaxSize()) {
        when (val l = levels) {
            UiState.Loading -> LoadingView()
            is UiState.Error -> ErrorView(l.message) { vm.loadLevels() }
            is UiState.Data -> Column(Modifier.fillMaxSize()) {
                Text("Speaking Studio", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.padding(start = 20.dp, top = 16.dp))
                val info = l.value.levels.firstOrNull { it.level == selected } ?: l.value.levels.first()
                Text(phaseLabel(info.phase), color = AppColors.Brand, fontWeight = FontWeight.Bold, modifier = Modifier.padding(start = 20.dp, top = 4.dp, bottom = 8.dp))
                LevelStrip(l.value.levels, info.level) { vm.select(it) }
                if (info.state == LevelState.LOCKED_ORDER || info.state == LevelState.LOCKED_PAYMENT) {
                    LockedLevel(info) { unlock = info.level }
                } else when (val t = task) {
                    null, UiState.Loading -> LoadingView()
                    is UiState.Error -> ErrorView(t.message) { vm.loadTask(info.level) }
                    is UiState.Data -> {
                        val d = t.value
                        LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(20.dp)) {
                            item {
                                Text(d.task.title, style = MaterialTheme.typography.titleLarge)
                                Spacer(Modifier.height(6.dp))
                                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Pill(if (d.task.bilingual) "English + Hindi allowed" else "100% English", if (d.task.bilingual) AppColors.Correct else AppColors.Brand)
                                    Pill("Goal ≥${d.task.accuracyTarget}%" + if (d.task.englishTarget > 0) " · ≥${d.task.englishTarget}% English" else "", AppColors.Progress)
                                    if (d.task.requiredResponses > 1) Pill("${d.progress.goodResponses}/${d.task.requiredResponses} good answers", AppColors.Muted)
                                    if (levelState(d.stateRaw) == LevelState.PASSED) Pill("Passed ✓", AppColors.Correct)
                                }
                                Spacer(Modifier.height(16.dp))
                                CoachCard(d.task.coachPrompt, d.task.goal) { vm.speak(d.task.coachPrompt) }
                                if (d.task.stimulusType != "chat") { Spacer(Modifier.height(14.dp)); Stimulus(d.task.stimulusType, d.task.mediaUrl, d.task.mediaCaption) }
                                Spacer(Modifier.height(18.dp))
                                Text("Speaking prompts — tap one to focus", fontWeight = FontWeight.Bold)
                                Spacer(Modifier.height(8.dp))
                                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    (d.task.prompts + (result?.followUps ?: emptyList())).distinct().forEach { p ->
                                        FilterChip(selected = focused == p, onClick = { vm.focus(p) }, label = { Text(p) })
                                    }
                                }
                                result?.let { r -> Spacer(Modifier.height(20.dp)); ResultCard(r, onSpeak = { vm.speak(it) }, onAsk = { vm.focus(it) }) }
                            }
                        }
                        SpeakBar(focused.orEmpty(), recording, scoring, vm.wave, onMic)
                    }
                }
            }
        }
        SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter))
        Confetti(confetti)
    }
    unlock?.let { UnlockSheet(it) { unlock = null } }
}

@Composable
private fun LevelStrip(levels: List<SpeakingLevel>, selected: Int, onSelect: (Int) -> Unit) {
    LazyRow(contentPadding = PaddingValues(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        items(levels, key = { it.level }) { l ->
            val active = l.level == selected
            val locked = l.state == LevelState.LOCKED_ORDER || l.state == LevelState.LOCKED_PAYMENT
            Column(
                Modifier.width(92.dp).height(70.dp).clip(RoundedCornerShape(16.dp))
                    .background(if (active) AppColors.Brand else MaterialTheme.colorScheme.surface)
                    .clickable { onSelect(l.level) }.padding(10.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("L${l.level}", fontWeight = FontWeight.ExtraBold, color = if (active) Color.White else MaterialTheme.colorScheme.onSurface, modifier = Modifier.weight(1f))
                    if (l.state == LevelState.PASSED) Icon(Icons.Rounded.CheckCircle, null, Modifier.size(16.dp), tint = if (active) Color.White else AppColors.Correct)
                    if (locked) Icon(Icons.Rounded.Lock, null, Modifier.size(14.dp), tint = if (active) Color.White.copy(alpha = 0.7f) else AppColors.Locked)
                }
                Spacer(Modifier.weight(1f))
                Text(l.name, maxLines = 1, overflow = TextOverflow.Ellipsis, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = if (active) Color.White else AppColors.Muted)
            }
        }
    }
}

@Composable
private fun LockedLevel(info: SpeakingLevel, onUnlock: () -> Unit) {
    Column(Modifier.fillMaxSize().padding(32.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Buddy(90.dp, BuddyMood.ENCOURAGING)
        Spacer(Modifier.height(16.dp))
        Text("Level ${info.level} · ${info.name}", style = MaterialTheme.typography.titleLarge)
        Spacer(Modifier.height(8.dp))
        Text(
            if (info.state == LevelState.LOCKED_ORDER) "Pass speaking Level ${info.level - 1} to open this level." else "This level needs to be unlocked.",
            textAlign = TextAlign.Center, color = AppColors.Muted,
        )
        if (info.state == LevelState.LOCKED_PAYMENT) { Spacer(Modifier.height(16.dp)); Button(onClick = onUnlock) { Text("How to unlock") } }
    }
}

@Composable
private fun CoachCard(prompt: String, goal: String, onHear: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp))
            .background(Brush.linearGradient(listOf(Color(0xFFEDEBFF), Color(0xFFF9F8FF)))).padding(16.dp),
    ) {
        Buddy(54.dp, animate = false)
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("AI Speaking Coach", fontWeight = FontWeight.ExtraBold, color = AppColors.Brand, modifier = Modifier.weight(1f))
                FilledTonalIconButton(onClick = onHear) { Icon(Icons.Rounded.VolumeUp, "Hear prompt", Modifier.size(20.dp)) }
            }
            Text("\"$prompt\"", fontSize = 16.sp, lineHeight = 23.sp, color = AppColors.Ink)
            Spacer(Modifier.height(8.dp))
            Text("Goal: $goal", color = AppColors.Muted, fontSize = 13.sp)
        }
    }
}

@Composable
private fun Stimulus(type: String, url: String?, caption: String?) {
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(MaterialTheme.colorScheme.surface)) {
        when {
            url == null -> Box(Modifier.fillMaxWidth().height(170.dp).background(AppColors.Brand.copy(alpha = 0.08f)), contentAlignment = Alignment.Center) {
                Icon(if (type == "video") Icons.Rounded.Videocam else Icons.Rounded.Image, null, tint = AppColors.Brand, modifier = Modifier.size(48.dp))
            }
            type == "image" -> AsyncImage(model = url, contentDescription = caption, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxWidth().height(200.dp))
            else -> VideoClip(url)
        }
        caption?.let { Text(it, color = AppColors.Muted, fontSize = 13.sp, modifier = Modifier.padding(12.dp)) }
    }
}

@Composable
private fun VideoClip(url: String) {
    val context = LocalContext.current
    val player = remember(url) { ExoPlayer.Builder(context).build().apply { setMediaItem(MediaItem.fromUri(url)); prepare() } }
    DisposableEffect(player) { onDispose { player.release() } }
    AndroidView(
        factory = { PlayerView(it).apply { this.player = player; useController = true } },
        modifier = Modifier.fillMaxWidth().aspectRatio(16f / 9f),
    )
}

@Composable
private fun ResultCard(r: SpeakingResult, onSpeak: (String) -> Unit, onAsk: (String) -> Unit) {
    val headline = when {
        r.newlyPassed -> "🎉 Level passed!"
        r.goodResponse && r.requiredResponses > 1 && !r.passed -> "Nice! ${r.goodResponses}/${r.requiredResponses} good answers"
        r.goodResponse -> "Great answer!"
        else -> "Good try — let's improve it"
    }
    Card(shape = RoundedCornerShape(20.dp)) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Buddy(44.dp, if (r.goodResponse) BuddyMood.CHEERING else BuddyMood.ENCOURAGING, animate = false)
                Spacer(Modifier.width(10.dp))
                Text(headline, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                Text("+${r.xpEarned} XP", fontWeight = FontWeight.ExtraBold, color = AppColors.Brand)
            }
            Spacer(Modifier.height(14.dp))
            GoalBar("Answer accuracy", r.answerAccuracy.toFloat(), r.accuracyTarget.toFloat())
            if (r.englishTarget > 0) {
                Spacer(Modifier.height(12.dp))
                GoalBar("English spoken", r.englishRatio.toFloat(), r.englishTarget.toFloat())
            } else {
                Spacer(Modifier.height(8.dp))
                Text("English spoken: ${r.englishRatio}% (Hindi is fine at this level)", color = AppColors.Muted, fontSize = 13.sp)
            }
            Spacer(Modifier.height(14.dp))
            Text("What we heard", fontWeight = FontWeight.Bold)
            Text("\"${r.transcript}\"", fontStyle = FontStyle.Italic)
            if (r.tips.isNotEmpty()) {
                Spacer(Modifier.height(14.dp))
                Text("Tips", fontWeight = FontWeight.Bold)
                r.tips.forEach { Text("💡 $it", modifier = Modifier.padding(top = 6.dp)) }
            }
            if (r.followUps.isNotEmpty()) {
                Spacer(Modifier.height(14.dp))
                Text("Follow-up questions — tap to answer next", fontWeight = FontWeight.Bold)
                r.followUps.forEach { q ->
                    Row(Modifier.fillMaxWidth().clickable { onAsk(q) }.padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = { onSpeak(q) }) { Icon(Icons.Rounded.VolumeUp, "Hear", tint = AppColors.Brand) }
                        Text(q, modifier = Modifier.weight(1f))
                        Icon(Icons.AutoMirrored.Rounded.ArrowForward, null)
                    }
                }
            }
        }
    }
}

@Composable
private fun SpeakBar(prompt: String, recording: Boolean, scoring: Boolean, wave: List<Float>, onMic: () -> Unit) {
    Surface(shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp), shadowElevation = 12.dp, color = MaterialTheme.colorScheme.surface) {
        Column(Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                when { scoring -> "Listening to your answer…"; recording -> "Speaking… tap to finish"; else -> "Answer: $prompt" },
                textAlign = TextAlign.Center, maxLines = 2, overflow = TextOverflow.Ellipsis, fontWeight = FontWeight.Bold,
            )
            if (recording) Waveform(wave)
            MicButton(recording = recording, busy = scoring, level = wave.lastOrNull() ?: 0f, size = 68.dp, onClick = onMic)
        }
    }
}
