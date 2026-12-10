package com.myenglishbuddy.app.ui.home

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.myenglishbuddy.app.data.AuthManager
import com.myenglishbuddy.app.data.AuthState
import com.myenglishbuddy.app.data.HomeLevel
import com.myenglishbuddy.app.data.HomeResponse
import com.myenglishbuddy.app.data.LevelState
import com.myenglishbuddy.app.data.Repository
import com.myenglishbuddy.app.ui.components.Buddy
import com.myenglishbuddy.app.ui.components.BuddyMood
import com.myenglishbuddy.app.ui.components.ErrorView
import com.myenglishbuddy.app.ui.components.LoadingView
import com.myenglishbuddy.app.ui.components.Pill
import com.myenglishbuddy.app.ui.components.StreakChip
import com.myenglishbuddy.app.ui.components.UiState
import com.myenglishbuddy.app.ui.components.XpChip
import com.myenglishbuddy.app.ui.components.appContainer
import com.myenglishbuddy.app.ui.components.containerViewModel
import com.myenglishbuddy.app.ui.components.friendly
import com.myenglishbuddy.app.ui.theme.AppColors
import com.myenglishbuddy.app.ui.theme.StreamRegistry
import com.myenglishbuddy.app.ui.theme.streamIcon
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

class HomeViewModel(private val repo: Repository, private val auth: AuthManager) : ViewModel() {
    private val _state = MutableStateFlow<UiState<HomeResponse>>(UiState.Loading)
    val state: StateFlow<UiState<HomeResponse>> = _state
    val refreshing = MutableStateFlow(false)

    init {
        viewModelScope.launch { auth.dataVersion.collect { load() } }
    }

    fun load(pull: Boolean = false) {
        viewModelScope.launch {
            if (pull) refreshing.value = true else if (_state.value !is UiState.Data) _state.value = UiState.Loading
            _state.value = try {
                repo.home().also { StreamRegistry.update(it.streams, it.pricing) }.let { UiState.Data(it) }
            } catch (e: Exception) { UiState.Error(e.friendly()) }
            refreshing.value = false
        }
    }

    fun setStream(id: String, onError: (String) -> Unit) {
        viewModelScope.launch { try { auth.setStream(id) } catch (e: Exception) { onError(e.friendly()) } }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(onRead: (Int) -> Unit, onSpeak: () -> Unit) {
    val c = appContainer()
    val vm = containerViewModel { HomeViewModel(it.repo, it.authManager) }
    val state by vm.state.collectAsState()
    val refreshing by vm.refreshing.collectAsState()
    val auth by c.authManager.state.collectAsState()
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    var unlockLevel by remember { mutableStateOf<Int?>(null) }
    val me = (auth as? AuthState.SignedIn)?.me

    fun open(l: HomeLevel) {
        when (l.state) {
            LevelState.PASSED, LevelState.CURRENT ->
                if (l.passage == null) scope.launch { snackbar.showSnackbar("This passage for your stream is coming soon.") } else onRead(l.level)
            LevelState.LOCKED_ORDER -> scope.launch { snackbar.showSnackbar("Pass Level ${l.level - 1} to open Level ${l.level}.") }
            LevelState.LOCKED_PAYMENT -> unlockLevel = l.level
        }
    }

    Box(Modifier.fillMaxSize()) {
        when (val s = state) {
            UiState.Loading -> LoadingView()
            is UiState.Error -> ErrorView(s.message) { vm.load() }
            is UiState.Data -> PullToRefreshBox(isRefreshing = refreshing, onRefresh = { vm.load(pull = true) }) {
                val h = s.value
                val streamId = h.profile.streamId ?: "cs"
                LazyColumn(contentPadding = PaddingValues(bottom = 24.dp)) {
                    item { Header(me?.user?.name, me?.user?.isGuest == true, h.profile.streakCount, h.profile.xp) }
                    item { HeroCard(h, streamId, onRead = { h.levels.getOrNull(h.readingCurrentLevel - 1)?.let { open(it) } }, onSpeak = onSpeak) }
                    item {
                        LazyRow(contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(StreamRegistry.streams.map { it.id to it.name }) { (id, name) ->
                                val color = AppColors.stream(id)
                                FilterChip(
                                    selected = streamId == id,
                                    onClick = { if (streamId != id) vm.setStream(id) { msg -> scope.launch { snackbar.showSnackbar(msg) } } },
                                    label = { Text(name, fontWeight = FontWeight.Bold) },
                                    leadingIcon = { Icon(streamIcon(id), null, Modifier.size(16.dp), tint = if (streamId == id) Color.White else color) },
                                    colors = FilterChipDefaults.filterChipColors(selectedContainerColor = color, selectedLabelColor = Color.White),
                                    shape = RoundedCornerShape(50),
                                )
                            }
                        }
                    }
                    item {
                        Row(Modifier.padding(start = 20.dp, end = 20.dp, top = 20.dp, bottom = 8.dp)) {
                            Text("Curriculum path", style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                            Text("L1 → L10", color = AppColors.Muted, fontWeight = FontWeight.SemiBold)
                        }
                    }
                    items(h.levels, key = { it.level }) { l ->
                        LevelCard(l, streamId, isCurrent = l.level == h.readingCurrentLevel) { open(l) }
                    }
                }
            }
        }
        SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter))
    }
    unlockLevel?.let { lvl -> UnlockSheet(lvl) { unlockLevel = null } }
}

@Composable
private fun Header(name: String?, isGuest: Boolean, streak: Int, xp: Int) {
    val first = name.orEmpty().split(" ").first()
    val hello = if (isGuest || first.isBlank() || first.lowercase().startsWith("anonymous")) "Hello!" else "Hi, $first!"
    Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(hello, style = MaterialTheme.typography.headlineSmall)
            Text("Ready for today's practice?", color = AppColors.Muted)
        }
        StreakChip(streak)
        Spacer(Modifier.width(8.dp))
        XpChip(xp)
    }
}

@Composable
private fun HeroCard(h: HomeResponse, streamId: String, onRead: () -> Unit, onSpeak: () -> Unit) {
    val current = h.levels.getOrNull(h.readingCurrentLevel - 1) ?: return
    val accent = AppColors.stream(streamId)
    val done = h.today.reading + h.today.speaking
    val goal = h.today.goal.coerceAtLeast(1)
    Column(
        Modifier.padding(start = 20.dp, end = 20.dp, top = 16.dp).fillMaxWidth().clip(RoundedCornerShape(24.dp))
            .background(Brush.linearGradient(listOf(AppColors.Brand, lerp(AppColors.Brand, accent, 0.5f))))
            .drawBehind {
                // Two soft circles give the card depth without an image.
                drawCircle(Color.White.copy(alpha = 0.08f), radius = size.height * 0.75f, center = Offset(size.width * 0.95f, -size.height * 0.1f))
                drawCircle(Color.White.copy(alpha = 0.05f), radius = size.height * 0.5f, center = Offset(size.width * 0.1f, size.height * 1.05f))
            }
            .padding(20.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text("Level ${h.readingCurrentLevel} of 10", color = Color.White.copy(alpha = 0.75f), fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(4.dp))
                Text(current.name.substringAfter("·").trim(), style = MaterialTheme.typography.titleLarge, color = Color.White)
                Spacer(Modifier.height(8.dp))
                Text("${h.levelsPassed} of 10 levels passed · goal ${current.threshold}%", color = Color.White)
            }
            Box(Modifier.size(74.dp), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(
                    progress = { (done.toFloat() / goal).coerceIn(0f, 1f) }, modifier = Modifier.fillMaxSize(),
                    color = AppColors.Accent, trackColor = Color.White.copy(alpha = 0.25f), strokeWidth = 8.dp,
                )
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("$done/$goal", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                    Text("today", color = Color.White.copy(alpha = 0.75f), fontSize = 11.sp)
                }
            }
        }
        Spacer(Modifier.height(16.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Button(
                onClick = onRead, modifier = Modifier.weight(1f).height(50.dp), shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = AppColors.Brand),
            ) { Icon(Icons.Rounded.PlayArrow, null); Text("Read L${h.readingCurrentLevel}") }
            OutlinedButton(
                onClick = onSpeak, modifier = Modifier.weight(1f).height(50.dp), shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, Color.White.copy(alpha = 0.6f)),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White),
            ) { Icon(Icons.Rounded.Mic, null); Text("Speak L${h.speakingCurrentLevel}") }
        }
    }
}

@Composable
private fun LevelCard(l: HomeLevel, streamId: String, isCurrent: Boolean, onClick: () -> Unit) {
    val locked = l.state == LevelState.LOCKED_ORDER || l.state == LevelState.LOCKED_PAYMENT
    val passed = l.state == LevelState.PASSED
    val accent = AppColors.stream(streamId)
    Card(
        onClick = onClick,
        modifier = Modifier.padding(horizontal = 20.dp, vertical = 6.dp).fillMaxWidth().alpha(if (locked) 0.6f else 1f),
        shape = RoundedCornerShape(20.dp),
        border = if (isCurrent) BorderStroke(2.dp, accent) else null,
    ) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.size(36.dp).clip(CircleShape).background(if (passed) AppColors.Correct else if (locked) AppColors.Locked else accent),
                    contentAlignment = Alignment.Center,
                ) {
                    if (passed) Icon(Icons.Rounded.Check, null, tint = Color.White, modifier = Modifier.size(20.dp))
                    else Text("${l.level}", color = Color.White, fontWeight = FontWeight.ExtraBold)
                }
                Spacer(Modifier.width(12.dp))
                Text(l.name, fontWeight = FontWeight.ExtraBold, modifier = Modifier.weight(1f))
                val (text, color) = when (l.state) {
                    LevelState.PASSED -> "%.1f%% ✓".format(l.bestScore ?: 0.0) to AppColors.Correct
                    LevelState.CURRENT -> (if (l.attempts > 0) "Best ${(l.bestScore ?: 0.0).toInt()}% · goal ${l.threshold}%" else "Goal ${l.threshold}%") to AppColors.Progress
                    LevelState.LOCKED_PAYMENT -> "Rs.${StreamRegistry.pricing.levelPriceInr} · goal ${l.threshold}%" to AppColors.Muted
                    LevelState.LOCKED_ORDER -> "Goal ${l.threshold}%" to AppColors.Muted
                }
                Pill(text, color)
            }
            Spacer(Modifier.height(8.dp))
            Text(l.profile, color = AppColors.Muted, fontSize = 13.sp)
            l.passage?.let { p ->
                Spacer(Modifier.height(10.dp))
                Text(
                    "“${p.sample}”",
                    fontStyle = FontStyle.Italic,
                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(accent.copy(alpha = 0.07f)).padding(12.dp),
                )
            }
            Spacer(Modifier.height(10.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    l.passage?.let { "${it.paragraphs} para · ${it.words} words · ~${it.wordsPerSentence} words/sent" } ?: "Coming soon",
                    color = AppColors.Muted, fontSize = 12.sp, modifier = Modifier.weight(1f),
                )
                Icon(if (locked) Icons.Rounded.Lock else Icons.AutoMirrored.Rounded.ArrowForward, null, tint = if (locked) AppColors.Locked else accent, modifier = Modifier.size(18.dp))
            }
        }
    }
}

/** Payments are not built yet: explains how to unlock for now. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun UnlockSheet(level: Int, onDismiss: () -> Unit) {
    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp).padding(bottom = 32.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Buddy(80.dp, BuddyMood.ENCOURAGING)
            Spacer(Modifier.height(12.dp))
            Text("Unlock Level $level", style = MaterialTheme.typography.titleLarge)
            Spacer(Modifier.height(8.dp))
            Text(
                "Levels 1–${StreamRegistry.pricing.freeLevels} are free. Level unlocks (Rs.${StreamRegistry.pricing.levelPriceInr} per level " +
                    "or Rs.${StreamRegistry.pricing.monthlyPriceInr}/month) are coming soon. " +
                    "Until then, your teacher or the My English Buddy team can open this level for you.",
                textAlign = TextAlign.Center, color = AppColors.Muted,
            )
            Spacer(Modifier.height(16.dp))
            Button(onClick = onDismiss, modifier = Modifier.fillMaxWidth().height(50.dp), shape = RoundedCornerShape(16.dp)) { Text("Got it") }
        }
    }
}
