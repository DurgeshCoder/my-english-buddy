package com.myenglishbuddy.app.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Stop
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.myenglishbuddy.app.ui.theme.AppColors
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

enum class BuddyMood { HAPPY, CHEERING, THINKING, ENCOURAGING }

/** "Buddy", the app's original mascot: a friendly open book with a face. */
@Composable
fun Buddy(size: Dp = 96.dp, mood: BuddyMood = BuddyMood.HAPPY, animate: Boolean = true) {
    val t = rememberInfiniteTransition(label = "buddy")
    val bounce by t.animateFloat(0f, 1f, infiniteRepeatable(tween(if (mood == BuddyMood.CHEERING) 450 else 1400, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "b")
    val a = if (animate) bounce else 0f
    val mod = when (mood) {
        BuddyMood.CHEERING -> Modifier.padding(bottom = (a * 8).dp).rotate((a - 0.5f) * 4f)
        BuddyMood.THINKING -> Modifier.rotate((a - 0.5f) * 3f)
        else -> Modifier.scale(1f + a * 0.03f)
    }
    Canvas(modifier = Modifier.size(size).then(mod)) {
        val w = this.size.width
        val h = this.size.height
        drawOval(Color.Black.copy(alpha = 0.08f), topLeft = Offset(w * 0.2f, h * 0.9f), size = Size(w * 0.6f, h * 0.08f))
        val left = Path().apply {
            moveTo(w * 0.5f, h * 0.2f); quadraticTo(w * 0.28f, h * 0.1f, w * 0.08f, h * 0.18f)
            lineTo(w * 0.08f, h * 0.82f); quadraticTo(w * 0.28f, h * 0.74f, w * 0.5f, h * 0.86f); close()
        }
        val right = Path().apply {
            moveTo(w * 0.5f, h * 0.2f); quadraticTo(w * 0.72f, h * 0.1f, w * 0.92f, h * 0.18f)
            lineTo(w * 0.92f, h * 0.82f); quadraticTo(w * 0.72f, h * 0.74f, w * 0.5f, h * 0.86f); close()
        }
        drawPath(left, AppColors.Brand)
        drawPath(right, androidx.compose.ui.graphics.lerp(AppColors.Brand, Color.White, 0.16f))
        drawLine(AppColors.BrandDark, Offset(w * 0.5f, h * 0.2f), Offset(w * 0.5f, h * 0.86f), strokeWidth = w * 0.02f)
        val eyeY = h * 0.44f
        for (x in listOf(w * 0.32f, w * 0.68f)) {
            if (mood == BuddyMood.CHEERING) {
                val p = Path().apply { moveTo(x - w * 0.07f, eyeY + h * 0.02f); quadraticTo(x, eyeY - h * 0.06f, x + w * 0.07f, eyeY + h * 0.02f) }
                drawPath(p, Color.White, style = Stroke(width = w * 0.035f, cap = StrokeCap.Round))
            } else {
                drawCircle(Color.White, w * 0.085f, Offset(x, eyeY))
                val dy = if (mood == BuddyMood.THINKING) -h * 0.025f else 0f
                drawCircle(AppColors.Ink, w * 0.045f, Offset(x + w * 0.015f, eyeY + dy))
                drawCircle(Color.White, w * 0.013f, Offset(x + w * 0.03f, eyeY + dy - h * 0.015f))
            }
        }
        val cheek = Color(0xFFFF9EB5).copy(alpha = 0.7f)
        drawCircle(cheek, w * 0.045f, Offset(w * 0.22f, h * 0.58f))
        drawCircle(cheek, w * 0.045f, Offset(w * 0.78f, h * 0.58f))
        val my = h * 0.6f
        when (mood) {
            BuddyMood.CHEERING -> drawPath(Path().apply { moveTo(w * 0.38f, my); quadraticTo(w * 0.5f, my + h * 0.14f, w * 0.62f, my); close() }, Color.White)
            BuddyMood.THINKING -> drawLine(Color.White, Offset(w * 0.43f, my + h * 0.03f), Offset(w * 0.57f, my + h * 0.01f), strokeWidth = w * 0.03f, cap = StrokeCap.Round)
            else -> drawPath(Path().apply { moveTo(w * 0.4f, my); quadraticTo(w * 0.5f, my + h * 0.08f, w * 0.6f, my) }, Color.White, style = Stroke(width = w * 0.03f, cap = StrokeCap.Round))
        }
    }
}

/** Circular score that counts up, with a tick at the goal. */
@Composable
fun ScoreRing(value: Float, goal: Float? = null, size: Dp = 150.dp, label: String? = null) {
    val anim = remember { Animatable(0f) }
    LaunchedEffect(value) { anim.animateTo(value, tween(1200, easing = FastOutSlowInEasing)) }
    val v = anim.value
    val color = if (goal != null && value >= goal) AppColors.Correct else AppColors.Progress
    Box(Modifier.size(size), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val stroke = this.size.width * 0.09f
            val arcSize = Size(this.size.width - stroke, this.size.height - stroke)
            val tl = Offset(stroke / 2, stroke / 2)
            drawArc(color.copy(alpha = 0.15f), 0f, 360f, false, tl, arcSize, style = Stroke(stroke))
            drawArc(color, -90f, 360f * (v / 100f).coerceIn(0f, 1f), false, tl, arcSize, style = Stroke(stroke, cap = StrokeCap.Round))
            if (goal != null) {
                val ang = Math.toRadians((-90 + 360 * goal / 100.0)).toFloat()
                val r = (this.size.width - stroke) / 2
                val c = Offset(this.size.width / 2, this.size.height / 2)
                val dir = Offset(cos(ang), sin(ang))
                drawLine(AppColors.Ink, c + dir * (r - stroke * 0.8f), c + dir * (r + stroke * 0.8f), strokeWidth = 6f, cap = StrokeCap.Round)
            }
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("%.1f%%".format(v), fontSize = (size.value * 0.17f).sp, fontWeight = FontWeight.ExtraBold)
            if (label != null) Text(label, style = MaterialTheme.typography.labelSmall, color = AppColors.Muted)
        }
    }
}

@Composable
fun Pill(text: String, color: Color, modifier: Modifier = Modifier) {
    Text(
        text,
        modifier = modifier.clip(RoundedCornerShape(20.dp)).background(color.copy(alpha = 0.12f)).padding(horizontal = 10.dp, vertical = 4.dp),
        color = color, fontWeight = FontWeight.Bold, fontSize = 12.sp,
    )
}

@Composable
fun StreakChip(streak: Int) {
    Text(
        "🔥 $streak",
        modifier = Modifier.clip(RoundedCornerShape(30.dp)).background(AppColors.AccentSoft).padding(horizontal = 12.dp, vertical = 6.dp),
        color = AppColors.AccentText, fontWeight = FontWeight.ExtraBold,
    )
}

@Composable
fun XpChip(xp: Int) {
    Row(
        Modifier.clip(RoundedCornerShape(30.dp)).background(AppColors.BrandSoft).padding(horizontal = 10.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Rounded.Bolt, null, tint = AppColors.Brand, modifier = Modifier.size(18.dp))
        Text("$xp XP", color = AppColors.Brand, fontWeight = FontWeight.ExtraBold)
    }
}

/** Big round mic button; a halo grows with the voice level while recording. */
@Composable
fun MicButton(recording: Boolean, busy: Boolean, level: Float, size: Dp = 72.dp, onClick: () -> Unit) {
    val haptic = LocalHapticFeedback.current
    val color = if (recording) AppColors.Practise else AppColors.Brand
    val halo by animateFloatAsState(if (recording) 1.15f + level * 0.55f else 1f, tween(90, easing = LinearEasing), label = "halo")
    Box(Modifier.size(size * 1.7f), contentAlignment = Alignment.Center) {
        if (recording) Box(Modifier.size(size * halo).clip(CircleShape).background(color.copy(alpha = 0.18f)))
        Box(
            Modifier.size(size).clip(CircleShape).background(color).clickable(enabled = !busy) {
                haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                onClick()
            },
            contentAlignment = Alignment.Center,
        ) {
            if (busy) CircularProgressIndicator(color = Color.White, strokeWidth = 3.dp, modifier = Modifier.size(size * 0.4f))
            else Icon(if (recording) Icons.Rounded.Stop else Icons.Rounded.Mic, "Microphone", tint = Color.White, modifier = Modifier.size(size * 0.45f))
        }
    }
}

@Composable
fun Waveform(levels: List<Float>, color: Color = AppColors.Practise) {
    Row(Modifier.height(40.dp), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
        levels.forEach { l ->
            Box(Modifier.padding(horizontal = 1.5.dp).width(4.dp).height((6 + l * 34).dp).clip(RoundedCornerShape(4.dp)).background(color))
        }
    }
}

@Composable
fun GoalBar(label: String, value: Float, target: Float) {
    val met = value >= target
    val c = if (met) AppColors.Correct else AppColors.Progress
    Column {
        Row {
            Text(label, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
            Text("${value.toInt()}%", color = c, fontWeight = FontWeight.ExtraBold)
        }
        Spacer(Modifier.height(6.dp))
        LinearProgressIndicator(
            progress = { (value / 100f).coerceIn(0f, 1f) },
            modifier = Modifier.fillMaxWidth().height(10.dp).clip(RoundedCornerShape(8.dp)),
            color = c, trackColor = AppColors.Locked.copy(alpha = 0.25f),
        )
        Spacer(Modifier.height(4.dp))
        Text(
            if (met) "Target met (≥${target.toInt()}%)" else "Target ≥${target.toInt()}% · need +${(target - value).toInt() + 1}%",
            fontSize = 12.sp, color = AppColors.Muted,
        )
    }
}

@Composable
fun WordChip(word: String, practise: Boolean = false, count: Int? = null, onClick: () -> Unit) {
    Row(
        Modifier.clip(RoundedCornerShape(20.dp))
            .background(if (practise) AppColors.PractiseBg else MaterialTheme.colorScheme.primaryContainer)
            .clickable(onClick = onClick).padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Rounded.VolumeUp, null, tint = if (practise) AppColors.Practise else AppColors.Brand, modifier = Modifier.size(16.dp))
        Spacer(Modifier.width(6.dp))
        Text(if (count == null) word else "$word  ${count}×", fontWeight = FontWeight.Bold, color = if (practise) AppColors.PractiseText else MaterialTheme.colorScheme.onPrimaryContainer)
    }
}

@Composable
fun LoadingView(message: String = "Loading…") {
    Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Buddy(80.dp, BuddyMood.THINKING)
        Spacer(Modifier.height(12.dp))
        Text(message, color = AppColors.Muted)
    }
}

@Composable
fun ErrorView(message: String, onRetry: (() -> Unit)? = null) {
    Column(Modifier.fillMaxSize().padding(32.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Buddy(90.dp, BuddyMood.THINKING)
        Spacer(Modifier.height(16.dp))
        Text(message, textAlign = TextAlign.Center, style = MaterialTheme.typography.bodyLarge)
        if (onRetry != null) {
            Spacer(Modifier.height(16.dp))
            OutlinedButton(onClick = onRetry) {
                Icon(Icons.Rounded.Refresh, null); Spacer(Modifier.width(6.dp)); Text("Try again")
            }
        }
    }
}

/** Lightweight confetti burst drawn on a Canvas. Change [trigger] to fire it. */
@Composable
fun Confetti(trigger: Int, modifier: Modifier = Modifier) {
    if (trigger == 0) return
    val progress = remember(trigger) { Animatable(0f) }
    val pieces = remember(trigger) {
        val colors = listOf(AppColors.Brand, AppColors.Accent, AppColors.Correct, AppColors.Practise, Color(0xFF4F7CFF))
        List(80) {
            val angle = Random.nextDouble(-Math.PI, 0.0)
            val speed = Random.nextDouble(0.5, 1.2).toFloat()
            Triple(Offset((cos(angle) * speed).toFloat(), (sin(angle) * speed).toFloat()), colors[it % colors.size], Random.nextFloat() * 360f)
        }
    }
    LaunchedEffect(trigger) { progress.animateTo(1f, tween(2600, easing = LinearEasing)) }
    if (progress.value >= 1f) return
    Canvas(modifier.fillMaxSize()) {
        val t = progress.value
        val origin = Offset(size.width / 2, size.height * 0.3f)
        pieces.forEach { (v, color, rot) ->
            val x = origin.x + v.x * size.width * 0.7f * t
            val y = origin.y + v.y * size.height * 0.5f * t + 0.5f * 1.6f * size.height * t * t
            rotate(rot + t * 720f, Offset(x, y)) {
                drawRect(color.copy(alpha = 1f - t * 0.6f), topLeft = Offset(x - 6f, y - 3f), size = Size(12f, 6f))
            }
        }
    }
}
