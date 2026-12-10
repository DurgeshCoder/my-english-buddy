package com.myenglishbuddy.app.ui.profile

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.AddCircleOutline
import androidx.compose.material.icons.rounded.CloudUpload
import androidx.compose.material.icons.rounded.DeleteForever
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.RemoveCircleOutline
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.myenglishbuddy.app.data.AuthState
import com.myenglishbuddy.app.data.LevelState
import com.myenglishbuddy.app.data.ProgressResponse
import com.myenglishbuddy.app.ui.components.StreakChip
import com.myenglishbuddy.app.ui.components.XpChip
import com.myenglishbuddy.app.ui.components.appContainer
import com.myenglishbuddy.app.ui.components.friendly
import com.myenglishbuddy.app.ui.theme.AppColors
import com.myenglishbuddy.app.ui.theme.StreamRegistry
import com.myenglishbuddy.app.ui.theme.streamIcon
import kotlinx.coroutines.launch
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.material.icons.rounded.ChevronRight

@Composable
fun ProfileScreen(onChangeStream: () -> Unit, onSaveProgress: () -> Unit) {
    val c = appContainer()
    val auth by c.authManager.state.collectAsState()
    val version by c.authManager.dataVersion.collectAsState()
    val me = (auth as? AuthState.SignedIn)?.me ?: return
    val scope = rememberCoroutineScope()
    val snackbar = remember { SnackbarHostState() }
    var confirmDelete by remember { mutableStateOf(false) }
    var goal by remember { mutableIntStateOf(me.profile.dailyGoal) }
    var progress by remember { mutableStateOf<ProgressResponse?>(null) }
    LaunchedEffect(version) { progress = runCatching { c.repo.progress() }.getOrNull() }
    val accent = AppColors.stream(me.profile.streamId)

    Box(Modifier.fillMaxSize()) {
        LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            item { Text("Profile", style = MaterialTheme.typography.headlineSmall) }
            item {
                Card(shape = RoundedCornerShape(20.dp)) {
                    Row(Modifier.padding(16.dp).fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(60.dp).clip(CircleShape).background(accent.copy(alpha = 0.15f)), contentAlignment = Alignment.Center) {
                            if (me.user.image != null) AsyncImage(me.user.image, null, Modifier.fillMaxSize())
                            else Icon(streamIcon(me.profile.streamId), null, tint = accent, modifier = Modifier.size(30.dp))
                        }
                        Spacer(Modifier.width(14.dp))
                        Column(Modifier.weight(1f)) {
                            Text(if (me.user.isGuest) "Guest learner" else me.user.name.ifBlank { "Learner" }, style = MaterialTheme.typography.titleMedium)
                            me.user.email?.let { Text(it, color = AppColors.Muted) }
                            Spacer(Modifier.height(6.dp))
                            Row { StreakChip(me.profile.streakCount); Spacer(Modifier.width(6.dp)); XpChip(me.profile.xp) }
                        }
                    }
                }
            }
            if (me.user.isGuest) item {
                Card(onClick = onSaveProgress, shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = AppColors.AccentSoft)) {
                    ListItem(
                        headlineContent = { Text("Save your progress", fontWeight = FontWeight.ExtraBold) },
                        supportingContent = { Text("Sign in so your levels and streak are never lost.") },
                        leadingContent = { Icon(Icons.Rounded.CloudUpload, null, tint = AppColors.AccentText) },
                        trailingContent = { Icon(Icons.AutoMirrored.Rounded.ArrowForward, null) },
                        colors = androidx.compose.material3.ListItemDefaults.colors(containerColor = Color.Transparent),
                    )
                }
            }
            item {
                Card(shape = RoundedCornerShape(20.dp)) {
                    ListItem(
                        modifier = Modifier.clickable(onClick = onChangeStream),
                        headlineContent = { Text("Study stream") },
                        supportingContent = { Text(StreamRegistry.name(me.profile.streamId) ?: "Not chosen") },
                        leadingContent = { Icon(streamIcon(me.profile.streamId), null, tint = accent) },
                        trailingContent = { Icon(Icons.Rounded.ChevronRight, null) },
                    )
                    HorizontalDivider()
                    ListItem(
                        headlineContent = { Text("Daily goal") },
                        supportingContent = { Text("Practice sessions per day") },
                        leadingContent = { Icon(Icons.Rounded.Flag, null, tint = AppColors.Brand) },
                        trailingContent = {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                fun set(v: Int) {
                                    if (v !in 1..10) return
                                    goal = v
                                    scope.launch {
                                        try { c.repo.updateProfile(dailyGoal = v); c.authManager.refreshMe(); c.authManager.dataChanged() }
                                        catch (e: Exception) { snackbar.showSnackbar(e.friendly()) }
                                    }
                                }
                                IconButton(onClick = { set(goal - 1) }) { Icon(Icons.Rounded.RemoveCircleOutline, "Less") }
                                Text("$goal", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                                IconButton(onClick = { set(goal + 1) }) { Icon(Icons.Rounded.AddCircleOutline, "More") }
                            }
                        },
                    )
                }
            }
            item {
                Text("Appearance", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(8.dp))
                AppearanceCard()
            }
            item {
                Text("Level progress", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(8.dp))
                Card(shape = RoundedCornerShape(20.dp)) {
                    Column(Modifier.padding(16.dp)) {
                        Row(Modifier.padding(bottom = 6.dp)) {
                            Text("Level", fontWeight = FontWeight.Bold, modifier = Modifier.width(56.dp))
                            Text("Goal", fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                            Text("Best", fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                            Text("Status", fontWeight = FontWeight.Bold, modifier = Modifier.width(96.dp))
                        }
                        progress?.readingByLevel?.forEach { r ->
                            val (text, color) = when (r.state) {
                                LevelState.PASSED -> "Passed" to AppColors.Correct
                                LevelState.CURRENT -> "In progress" to AppColors.Progress
                                else -> "Locked" to AppColors.Muted
                            }
                            Row(Modifier.padding(vertical = 6.dp)) {
                                Text("L${r.level}", modifier = Modifier.width(56.dp))
                                Text("${r.threshold}%", modifier = Modifier.weight(1f))
                                Text(r.bestScore?.let { "%.1f%%".format(it) } ?: "—", modifier = Modifier.weight(1f))
                                Text(text, color = color, fontWeight = FontWeight.Bold, modifier = Modifier.width(96.dp))
                            }
                        } ?: Text("Loading…", color = AppColors.Muted)
                    }
                }
            }
            item {
                Card(shape = RoundedCornerShape(20.dp)) {
                    if (!me.user.isGuest) {
                        ListItem(
                            modifier = Modifier.clickable { scope.launch { c.authManager.signOut() } },
                            headlineContent = { Text("Sign out") },
                            leadingContent = { Icon(Icons.AutoMirrored.Rounded.Logout, null) },
                        )
                        HorizontalDivider()
                    }
                    ListItem(
                        modifier = Modifier.clickable { confirmDelete = true },
                        headlineContent = { Text("Delete account", color = AppColors.Practise) },
                        supportingContent = { Text("Removes your progress and recordings") },
                        leadingContent = { Icon(Icons.Rounded.DeleteForever, null, tint = AppColors.Practise) },
                    )
                }
            }
            item { Text("My English Buddy · v0.1.0", color = AppColors.Muted, fontSize = 12.sp, modifier = Modifier.fillMaxWidth().padding(bottom = 8.dp)) }
        }
        SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter))
    }

    if (confirmDelete) {
        AlertDialog(
            onDismissRequest = { confirmDelete = false },
            title = { Text("Delete your account?") },
            text = { Text("Your levels, scores, streak and recordings will be deleted. This cannot be undone.") },
            confirmButton = {
                Button(
                    onClick = {
                        confirmDelete = false
                        scope.launch { try { c.authManager.deleteAccount() } catch (e: Exception) { snackbar.showSnackbar(e.friendly()) } }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = AppColors.Practise),
                ) { Text("Delete") }
            },
            dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text("Cancel") } },
        )
    }
}
