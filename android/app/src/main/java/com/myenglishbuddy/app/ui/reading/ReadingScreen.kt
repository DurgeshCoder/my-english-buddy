package com.myenglishbuddy.app.ui.reading

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.RecordVoiceOver
import androidx.compose.material.icons.rounded.Stop
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.myenglishbuddy.app.data.ParagraphResult
import com.myenglishbuddy.app.data.PassageWord
import com.myenglishbuddy.app.ui.components.ErrorView
import com.myenglishbuddy.app.ui.components.LoadingView
import com.myenglishbuddy.app.ui.components.MicButton
import com.myenglishbuddy.app.ui.components.Pill
import com.myenglishbuddy.app.ui.components.UiState
import com.myenglishbuddy.app.ui.components.Waveform
import com.myenglishbuddy.app.ui.components.WordChip
import com.myenglishbuddy.app.ui.components.containerViewModel
import com.myenglishbuddy.app.ui.theme.AppColors
import com.myenglishbuddy.app.ui.theme.StreamRegistry

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun ReadingScreen(level: Int, onBack: () -> Unit, onFinished: () -> Unit) {
    val vm = containerViewModel(key = "read-$level") { ReadingViewModel(it, level) }
    val state by vm.state.collectAsState()
    val mode by vm.mode.collectAsState()
    val speed by vm.speed.collectAsState()
    val active by vm.activeParagraph.collectAsState()
    val karaoke by vm.karaokeWord.collectAsState()
    val recording by vm.recording.collectAsState()
    val scoring by vm.scoring.collectAsState()
    val snackbar = remember { SnackbarHostState() }
    val context = LocalContext.current
    var showWords by remember { mutableStateOf(false) }

    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) vm.toggleRecord()
    }
    fun onMic() {
        if (recording || ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) vm.toggleRecord()
        else permission.launch(Manifest.permission.RECORD_AUDIO)
    }

    LaunchedEffect(Unit) { vm.messages.collect { snackbar.showSnackbar(it) } }
    LaunchedEffect(Unit) { vm.finished.collect { onFinished() } }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Reading · Level $level") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, "Back") } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Transparent),
            )
        },
        snackbarHost = { SnackbarHost(snackbar) },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        when (val s = state) {
            UiState.Loading -> Box(Modifier.padding(pad)) { LoadingView("Getting your passage…") }
            is UiState.Error -> Box(Modifier.padding(pad)) { ErrorView(s.message) { vm.load() } }
            is UiState.Data -> {
                val data = s.value
                val p = data.passage
                val accent = AppColors.stream(p.streamId)
                val correct = vm.results.values.sumOf { it.mainCorrect }
                val total = vm.results.values.sumOf { it.mainTotal }
                Column(Modifier.padding(pad).fillMaxSize()) {
                    LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 20.dp)) {
                        item {
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Pill("Level ${p.level} · ${p.levelName.substringBefore("·").trim()}", AppColors.Brand)
                                Pill(StreamRegistry.name(p.streamId) ?: "", accent)
                                Pill("Goal ${data.threshold}%", AppColors.Progress)
                            }
                            Spacer(Modifier.height(12.dp))
                            Text(p.title, style = MaterialTheme.typography.headlineSmall)
                            Spacer(Modifier.height(4.dp))
                            Text("${p.paragraphs.size} paragraphs · ${p.wordCount} words (${p.mainWordCount} main words scored)", color = AppColors.Muted)
                            Spacer(Modifier.height(14.dp))
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                FilledTonalButton(onClick = { vm.toggleListen() }, enabled = !recording && !scoring, modifier = Modifier.weight(1f)) {
                                    Icon(if (mode == ReadMode.LISTENING) Icons.Rounded.Stop else Icons.Rounded.VolumeUp, null)
                                    Spacer(Modifier.width(6.dp))
                                    Text(if (mode == ReadMode.LISTENING) "Stop" else "Listen (AI)")
                                }
                                Spacer(Modifier.width(8.dp))
                                SingleChoiceSegmentedButtonRow {
                                    listOf(0.85f, 1f).forEachIndexed { i, sp ->
                                        SegmentedButton(selected = speed == sp, onClick = { vm.setSpeed(sp) }, shape = SegmentedButtonDefaults.itemShape(i, 2)) {
                                            Text(if (sp == 1f) "1x" else "0.85x")
                                        }
                                    }
                                }
                            }
                            Spacer(Modifier.height(10.dp))
                            Text(
                                "Words to practise turn coral. Tap any word to hear it. Small words like \"a\", \"the\", \"of\" are not scored.",
                                fontSize = 12.5.sp,
                                modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(AppColors.PractiseBg.copy(alpha = 0.6f)).padding(10.dp),
                            )
                            Spacer(Modifier.height(16.dp))
                        }
                        items(p.paragraphs.size) { i ->
                            ParagraphCard(
                                index = i,
                                words = p.paragraphs[i],
                                scored = vm.results[i],
                                isActive = i == active && (mode != ReadMode.IDLE || vm.results.isNotEmpty() || recording),
                                karaokeIndex = if (mode == ReadMode.LISTENING && i == active) karaoke else null,
                                accent = accent,
                                threshold = data.threshold,
                                onSelect = { vm.selectParagraph(i) },
                                onWord = { vm.playWord(it) },
                            )
                        }
                        item {
                            OutlinedButton(onClick = { showWords = true }, modifier = Modifier.fillMaxWidth()) {
                                Icon(Icons.Rounded.RecordVoiceOver, null); Spacer(Modifier.width(6.dp))
                                Text("Main words & pronunciation (${p.mainWords.size})")
                            }
                        }
                    }
                    RecordBar(
                        paragraph = active, total = p.paragraphs.size, done = vm.results.size,
                        recording = recording, scoring = scoring, levels = vm.levels,
                        liveScore = if (total == 0) null else correct * 100f / total, goal = data.threshold.toFloat(),
                        enabled = mode != ReadMode.LISTENING, onMic = ::onMic,
                    )
                }
                if (showWords) {
                    ModalBottomSheet(onDismissRequest = { showWords = false }) {
                        WordsSheet("Main words & pronunciation", p.mainWords) { vm.playWord(it) }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WordsSheet(title: String, words: List<String>, practise: Boolean = false, onWord: (String) -> Unit) {
    Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp).padding(bottom = 32.dp)) {
        Text(title, style = MaterialTheme.typography.titleLarge)
        Text("Tap a word to hear it.", color = AppColors.Muted)
        Spacer(Modifier.height(16.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            words.forEach { w -> WordChip(w, practise = practise) { onWord(w) } }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ParagraphCard(
    index: Int, words: List<PassageWord>, scored: ParagraphResult?, isActive: Boolean, karaokeIndex: Int?,
    accent: Color, threshold: Int, onSelect: () -> Unit, onWord: (String) -> Unit,
) {
    val border by animateColorAsState(if (isActive) accent else Color.Transparent, label = "border")
    Column(
        Modifier.padding(bottom = 12.dp).fillMaxWidth().clip(RoundedCornerShape(18.dp))
            .background(MaterialTheme.colorScheme.surface)
            .border(BorderStroke(2.dp, border), RoundedCornerShape(18.dp))
            .clickable(onClick = onSelect).padding(16.dp),
    ) {
        Row {
            Text("Paragraph ${index + 1}", fontWeight = FontWeight.Bold, color = AppColors.Muted, fontSize = 12.sp, modifier = Modifier.weight(1f))
            scored?.let {
                val pct = if (it.mainTotal == 0) 100 else it.mainCorrect * 100 / it.mainTotal
                Text("${it.mainCorrect}/${it.mainTotal} ✓", fontWeight = FontWeight.ExtraBold, fontSize = 12.sp, color = if (pct >= threshold) AppColors.Correct else AppColors.Progress)
            }
        }
        Spacer(Modifier.height(8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            words.forEachIndexed { i, w ->
                val sw = scored?.words?.getOrNull(i)
                val miss = sw != null && sw.main && !sw.correct
                val hit = sw != null && sw.main && sw.correct
                val karaoke = karaokeIndex == i
                val bg = when {
                    karaoke -> AppColors.Accent.copy(alpha = 0.45f)
                    miss -> AppColors.PractiseBg
                    else -> Color.Transparent
                }
                Text(
                    w.text,
                    fontSize = 19.sp, lineHeight = 28.sp, fontFamily = FontFamily.Serif,
                    fontWeight = if (karaoke) FontWeight.ExtraBold else FontWeight.Medium,
                    color = if (miss) AppColors.PractiseText else MaterialTheme.colorScheme.onSurface,
                    textDecoration = if (hit) TextDecoration.Underline else null,
                    modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(bg)
                        .then(if (w.main) Modifier.clickable { onWord(w.text) } else Modifier)
                        .padding(horizontal = 3.dp, vertical = 1.dp),
                )
            }
        }
    }
}

@Composable
private fun RecordBar(
    paragraph: Int, total: Int, done: Int, recording: Boolean, scoring: Boolean, levels: List<Float>,
    liveScore: Float?, goal: Float, enabled: Boolean, onMic: () -> Unit,
) {
    val hint = when {
        scoring -> "Checking your pronunciation…"
        recording -> "Reading paragraph ${paragraph + 1}… tap to stop"
        done == 0 -> "Tap the mic and read paragraph 1 aloud"
        else -> "Tap the mic for paragraph ${paragraph + 1} of $total"
    }
    Surface(shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp), shadowElevation = 12.dp, color = MaterialTheme.colorScheme.surface) {
        Row(Modifier.navigationBarsPadding().padding(start = 20.dp, end = 8.dp, top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(hint, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(6.dp))
                if (recording) Waveform(levels)
                else Row(verticalAlignment = Alignment.CenterVertically) {
                    repeat(total) { i ->
                        Box(
                            Modifier.padding(end = 6.dp).width(26.dp).height(8.dp).clip(RoundedCornerShape(6.dp)).background(
                                when {
                                    i < done -> AppColors.Correct
                                    i == paragraph -> AppColors.Brand
                                    else -> AppColors.Locked.copy(alpha = 0.4f)
                                },
                            ),
                        )
                    }
                    Spacer(Modifier.weight(1f))
                    if (liveScore != null) Text(
                        "${liveScore.toInt()}% · goal ${goal.toInt()}%", fontWeight = FontWeight.ExtraBold,
                        color = if (liveScore >= goal) AppColors.Correct else AppColors.Progress,
                    )
                }
            }
            MicButton(recording = recording, busy = scoring, level = levels.lastOrNull() ?: 0f, size = 64.dp, onClick = { if (enabled || recording) onMic() })
        }
    }
}
