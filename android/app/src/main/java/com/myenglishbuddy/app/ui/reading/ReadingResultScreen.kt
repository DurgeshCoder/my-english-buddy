package com.myenglishbuddy.app.ui.reading

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.myenglishbuddy.app.audio.UrlPlayer
import com.myenglishbuddy.app.data.LevelState
import com.myenglishbuddy.app.data.levelState
import com.myenglishbuddy.app.ui.components.Buddy
import com.myenglishbuddy.app.ui.components.BuddyMood
import com.myenglishbuddy.app.ui.components.Confetti
import com.myenglishbuddy.app.ui.components.ScoreRing
import com.myenglishbuddy.app.ui.components.WordChip
import com.myenglishbuddy.app.ui.components.appContainer
import com.myenglishbuddy.app.ui.home.UnlockSheet
import com.myenglishbuddy.app.ui.theme.AppColors
import kotlinx.coroutines.launch
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.DisposableEffect

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ReadingResultScreen(level: Int, onHome: () -> Unit, onOpenLevel: (Int) -> Unit) {
    val c = appContainer()
    val r = c.lastReadingResult ?: run { LaunchedEffect(Unit) { onHome() }; return }
    val haptic = LocalHapticFeedback.current
    val scope = rememberCoroutineScope()
    var confetti by remember { mutableIntStateOf(0) }
    var unlock by remember { mutableStateOf<Int?>(null) }
    val player = remember { UrlPlayer(c.appContext) }
    DisposableEffect(Unit) { onDispose { player.release() } }

    LaunchedEffect(Unit) {
        if (r.newlyPassed) { haptic.performHapticFeedback(HapticFeedbackType.LongPress); confetti++ }
    }
    val gap = r.threshold - r.accuracy
    val title = when {
        r.newlyPassed -> "Level $level passed!"
        r.passed -> "Great reading!"
        gap <= 5 -> "So close!"
        else -> "Good effort!"
    }
    val next = r.nextLevel
    val nextState = next?.let { levelState(it.state) }
    val subtitle = when {
        r.newlyPassed -> if (next != null) "Level ${next.level} is ${if (nextState == LevelState.CURRENT) "open" else "next"} for you." else "You finished all 10 levels!"
        r.passed -> "You are above the ${r.threshold}% goal."
        else -> "Practise the coral words below and try again to reach ${r.threshold}%."
    }

    Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        Column(
            Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(Modifier.fillMaxWidth()) { IconButton(onClick = onHome) { Icon(Icons.Rounded.Close, "Close") } }
            Buddy(110.dp, if (r.passed) BuddyMood.CHEERING else BuddyMood.ENCOURAGING)
            Spacer(Modifier.height(12.dp))
            Text(title, style = MaterialTheme.typography.headlineMedium, textAlign = TextAlign.Center)
            Spacer(Modifier.height(6.dp))
            Text(subtitle, color = AppColors.Muted, textAlign = TextAlign.Center)
            Spacer(Modifier.height(24.dp))
            ScoreRing(r.accuracy.toFloat(), r.threshold.toFloat(), 170.dp, "goal ${r.threshold}%")
            Spacer(Modifier.height(12.dp))
            Text("${r.mainCorrect} of ${r.mainTotal} main words correct", fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(20.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Reward("⚡  +${r.xpEarned} XP")
                Reward("🔥  ${r.streak}-day streak")
            }
            if (r.redWords.isNotEmpty()) {
                Spacer(Modifier.height(28.dp))
                Column(Modifier.fillMaxWidth()) {
                    Text("Words to practise (${r.redWords.size})", style = MaterialTheme.typography.titleMedium)
                    Text("Tap each word, listen, and say it out loud twice.", color = AppColors.Muted)
                    Spacer(Modifier.height(12.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        r.redWords.forEach { w ->
                            WordChip(w, practise = true) {
                                scope.launch { runCatching { player.playOnce(c.repo.wordAudio(w)) } }
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(32.dp))
            if (r.passed && next != null) {
                Button(
                    onClick = { if (nextState == LevelState.LOCKED_PAYMENT) unlock = next.level else onOpenLevel(next.level) },
                    modifier = Modifier.fillMaxWidth().height(56.dp), shape = RoundedCornerShape(16.dp),
                ) { Text("Go to Level ${next.level}") }
            } else {
                Button(onClick = { onOpenLevel(level) }, modifier = Modifier.fillMaxWidth().height(56.dp), shape = RoundedCornerShape(16.dp)) { Text("Try again") }
            }
            Spacer(Modifier.height(10.dp))
            OutlinedButton(onClick = onHome, modifier = Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(16.dp)) { Text("Back to home") }
            Spacer(Modifier.height(24.dp))
        }
        Confetti(confetti)
    }
    unlock?.let { UnlockSheet(it) { unlock = null } }
}

@Composable
private fun Reward(text: String) {
    Text(
        text, fontWeight = FontWeight.ExtraBold,
        modifier = Modifier.clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface).padding(horizontal = 14.dp, vertical = 10.dp),
    )
}

