package com.myenglishbuddy.app.ui.progress

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.myenglishbuddy.app.AppContainer
import com.myenglishbuddy.app.audio.UrlPlayer
import com.myenglishbuddy.app.data.LevelState
import com.myenglishbuddy.app.data.ProgressResponse
import com.myenglishbuddy.app.data.ReadingLevelRow
import com.myenglishbuddy.app.ui.components.ErrorView
import com.myenglishbuddy.app.ui.components.LoadingView
import com.myenglishbuddy.app.ui.components.StreakChip
import com.myenglishbuddy.app.ui.components.UiState
import com.myenglishbuddy.app.ui.components.WordChip
import com.myenglishbuddy.app.ui.components.XpChip
import com.myenglishbuddy.app.ui.components.containerViewModel
import com.myenglishbuddy.app.ui.components.friendly
import com.myenglishbuddy.app.ui.theme.AppColors
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch

class ProgressViewModel(private val c: AppContainer) : ViewModel() {
    val state = MutableStateFlow<UiState<ProgressResponse>>(UiState.Loading)
    val refreshing = MutableStateFlow(false)
    private val player = UrlPlayer(c.appContext)

    init { viewModelScope.launch { c.authManager.dataVersion.collect { load() } } }

    fun load(pull: Boolean = false) {
        viewModelScope.launch {
            if (pull) refreshing.value = true
            state.value = try { UiState.Data(c.repo.progress()) } catch (e: Exception) { UiState.Error(e.friendly()) }
            refreshing.value = false
        }
    }

    fun playWord(w: String) { viewModelScope.launch { runCatching { player.playOnce(c.repo.wordAudio(w)) } } }

    override fun onCleared() = player.release()
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun ProgressScreen(onContinue: (Int) -> Unit) {
    val vm = containerViewModel { ProgressViewModel(it) }
    val state by vm.state.collectAsState()
    val refreshing by vm.refreshing.collectAsState()
    when (val s = state) {
        UiState.Loading -> LoadingView()
        is UiState.Error -> ErrorView(s.message) { vm.load() }
        is UiState.Data -> PullToRefreshBox(isRefreshing = refreshing, onRefresh = { vm.load(true) }) {
            val p = s.value
            LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                item {
                    Text("Your progress", style = MaterialTheme.typography.headlineSmall)
                    Spacer(Modifier.height(10.dp))
                    Row { StreakChip(p.profile.streak); Spacer(Modifier.width(8.dp)); XpChip(p.profile.xp) }
                }
                item {
                    val t = p.tiles
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            Tile("Current level", "L${t.currentLevel} / 10", "${t.currentThreshold}% goal", AppColors.Brand, Modifier.weight(1f))
                            Tile(
                                "Mean accuracy", t.meanAccuracy?.let { "%.1f%%".format(it) } ?: "—",
                                when { t.meanAccuracy == null -> "Read a passage to start"; t.meanAccuracy >= t.currentThreshold -> "Above your goal"; else -> "Below your goal" },
                                AppColors.Correct, Modifier.weight(1f),
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            Tile("Levels passed", "${t.levelsPassed} of 10", "${10 - t.levelsPassed} to go", AppColors.Progress, Modifier.weight(1f))
                            Tile("Words mastered", "${t.wordsMastered}", "${p.recurringRedWords.size} to practise", AppColors.Practise, Modifier.weight(1f))
                        }
                        Button(onClick = { onContinue(t.currentLevel) }, modifier = Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(16.dp)) {
                            Icon(Icons.Rounded.PlayArrow, null); Text("Continue Level ${t.currentLevel}")
                        }
                    }
                }
                item {
                    Section("Reading accuracy by level", "Best score vs pass goal (60% at L1, +4% per level)") {
                        ReadingChart(p.readingByLevel)
                        Row(Modifier.padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                            Legend(AppColors.Correct, "Passed"); Spacer(Modifier.width(12.dp))
                            Legend(AppColors.Progress, "Best score"); Spacer(Modifier.width(12.dp))
                            Legend(AppColors.Locked, "Goal")
                        }
                    }
                }
                if (p.recurringRedWords.isNotEmpty()) item {
                    Section("Words to practise", "Words you misread more than once. Tap to hear.") {
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            p.recurringRedWords.forEach { w -> WordChip(w.word, practise = true, count = w.count) { vm.playWord(w.word) } }
                        }
                    }
                }
                item {
                    Section("Speaking", "Current speaking level: L${p.speakingCurrentLevel}") {
                        val rows = p.speakingByLevel.filter { it.bestScore != null }
                        if (rows.isEmpty()) Text("No speaking practice yet. Open the Speak tab to start.", color = AppColors.Muted)
                        rows.forEach { r ->
                            Row(Modifier.padding(bottom = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                                Text("L${r.level}", fontWeight = FontWeight.ExtraBold, modifier = Modifier.width(36.dp))
                                LinearProgressIndicator(
                                    progress = { ((r.bestScore ?: 0.0) / 100).toFloat() },
                                    modifier = Modifier.weight(1f).height(10.dp).clip(RoundedCornerShape(6.dp)),
                                    color = if (r.state == LevelState.PASSED) AppColors.Correct else AppColors.Progress,
                                    trackColor = AppColors.Locked.copy(alpha = 0.25f),
                                )
                                Spacer(Modifier.width(10.dp))
                                Text("${r.bestScore?.toInt()}% · ${r.bestEnglishRatio?.toInt() ?: 0}% EN", fontSize = 12.sp, color = AppColors.Muted)
                            }
                        }
                    }
                }
                item {
                    Section("Recent reading attempts", null) {
                        if (p.recentAttempts.isEmpty()) Text("Your attempts will show here.", color = AppColors.Muted)
                        p.recentAttempts.forEach { a ->
                            val c = if (a.passed) AppColors.Correct else AppColors.Progress
                            Row(Modifier.fillMaxWidth().padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                                Box(Modifier.size(40.dp).clip(CircleShape).background(c.copy(alpha = 0.15f)), contentAlignment = Alignment.Center) {
                                    Text("L${a.level}", color = c, fontWeight = FontWeight.ExtraBold, fontSize = 13.sp)
                                }
                                Spacer(Modifier.width(12.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(a.title, maxLines = 1, overflow = TextOverflow.Ellipsis, fontWeight = FontWeight.SemiBold)
                                    Text("${a.words} words · ${a.redWordCount} to practise", fontSize = 12.sp, color = AppColors.Muted)
                                }
                                Text("%.1f%%".format(a.accuracy ?: 0.0), fontWeight = FontWeight.ExtraBold, color = c)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun Tile(label: String, value: String, hint: String, color: Color, modifier: Modifier) {
    Card(modifier, shape = RoundedCornerShape(20.dp)) {
        Column(Modifier.padding(14.dp)) {
            Text(label, color = AppColors.Muted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(10.dp))
            Text(value, fontSize = 24.sp, fontWeight = FontWeight.ExtraBold, color = color)
            Text(hint, color = AppColors.Muted, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

@Composable
private fun Section(title: String, subtitle: String?, content: @Composable () -> Unit) {
    Card(Modifier.fillMaxWidth(), shape = RoundedCornerShape(20.dp)) {
        Column(Modifier.padding(16.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            subtitle?.let { Text(it, color = AppColors.Muted, fontSize = 12.sp) }
            Spacer(Modifier.height(12.dp))
            content()
        }
    }
}

@Composable
private fun Legend(color: Color, label: String) {
    Box(Modifier.size(10.dp).clip(CircleShape).background(color))
    Spacer(Modifier.width(4.dp))
    Text(label, fontSize = 11.sp, color = AppColors.Muted)
}

/** Paired bars per level: best score (green if passed) and the pass goal (grey). */
@Composable
private fun ReadingChart(rows: List<ReadingLevelRow>) {
    val labelColor = AppColors.Muted
    Column {
        Canvas(Modifier.fillMaxWidth().height(180.dp)) {
            val n = rows.size.coerceAtLeast(1)
            val slot = size.width / n
            val barW = slot * 0.28f
            for (g in listOf(20f, 40f, 60f, 80f, 100f)) {
                val y = size.height * (1 - g / 100f)
                drawLine(AppColors.Locked.copy(alpha = 0.3f), Offset(0f, y), Offset(size.width, y), strokeWidth = 1f)
            }
            rows.forEachIndexed { i, r ->
                val x0 = i * slot + slot / 2 - barW - 1f
                val score = (r.bestScore ?: 0.0).toFloat()
                val sh = size.height * score / 100f
                drawRoundRect(
                    if (r.state == LevelState.PASSED) AppColors.Correct else AppColors.Progress,
                    topLeft = Offset(x0, size.height - sh), size = Size(barW, sh), cornerRadius = CornerRadius(6f, 6f),
                )
                val gh = size.height * r.threshold / 100f
                drawRoundRect(
                    AppColors.Locked.copy(alpha = 0.5f),
                    topLeft = Offset(x0 + barW + 2f, size.height - gh), size = Size(barW, gh), cornerRadius = CornerRadius(6f, 6f),
                )
            }
        }
        Row(Modifier.fillMaxWidth()) {
            rows.forEach { r -> Text("L${r.level}", fontSize = 10.sp, color = labelColor, modifier = Modifier.weight(1f), textAlign = androidx.compose.ui.text.style.TextAlign.Center) }
        }
    }
}
