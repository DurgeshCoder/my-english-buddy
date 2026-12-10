package com.myenglishbuddy.app.ui.onboarding

import android.content.Context
import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccountCircle
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Forum
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material.icons.rounded.Mail
import androidx.compose.material.icons.rounded.RecordVoiceOver
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.myenglishbuddy.app.BuildConfig
import com.myenglishbuddy.app.data.ApiException
import com.myenglishbuddy.app.ui.components.Buddy
import com.myenglishbuddy.app.ui.components.BuddyMood
import com.myenglishbuddy.app.ui.components.appContainer
import com.myenglishbuddy.app.ui.components.friendly
import com.myenglishbuddy.app.ui.theme.AppColors
import com.myenglishbuddy.app.ui.theme.StreamRegistry
import com.myenglishbuddy.app.ui.theme.streamIcon
import kotlinx.coroutines.launch

@Composable
fun WelcomeScreen(onStart: () -> Unit, onHaveAccount: () -> Unit) {
    Column(
        Modifier.fillMaxSize()
            .background(Brush.verticalGradient(listOf(AppColors.BrandSoft, AppColors.Surface)))
            .safeDrawingPadding().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Spacer(Modifier.weight(1f))
        Buddy(160.dp, BuddyMood.CHEERING)
        Spacer(Modifier.height(28.dp))
        Text("Hi, I'm Buddy!", style = MaterialTheme.typography.displaySmall, textAlign = TextAlign.Center, color = AppColors.Ink)
        Spacer(Modifier.height(12.dp))
        Text(
            "Read technical English aloud, fix your pronunciation word by word, and speak without hesitation — in 10 levels made for your stream.",
            style = MaterialTheme.typography.bodyLarge, color = AppColors.Muted, textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(24.dp))
        Feature(Icons.Rounded.RecordVoiceOver, "Reading Studio with word-by-word feedback")
        Feature(Icons.Rounded.Forum, "AI speaking coach — Hindi is OK to start")
        Feature(Icons.Rounded.LocalFireDepartment, "Streaks, XP and level-ups")
        Spacer(Modifier.weight(1f))
        Button(onClick = onStart, modifier = Modifier.fillMaxWidth().height(56.dp), shape = RoundedCornerShape(16.dp)) { Text("Let's start") }
        TextButton(onClick = onHaveAccount) { Text("I already have an account") }
    }
}

@Composable
private fun Feature(icon: androidx.compose.ui.graphics.vector.ImageVector, text: String) {
    Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.clip(RoundedCornerShape(12.dp)).background(AppColors.Card).padding(8.dp)) {
            Icon(icon, null, tint = AppColors.Brand, modifier = Modifier.size(20.dp))
        }
        Spacer(Modifier.width(12.dp))
        Text(text, fontWeight = FontWeight.SemiBold, color = AppColors.Ink)
    }
}

/** Pick a study stream. Before sign-in the choice is saved and applied after sign-in. */
@Composable
fun StreamPickerScreen(onDone: () -> Unit) {
    val c = appContainer()
    val scope = rememberCoroutineScope()
    val snackbar = remember { SnackbarHostState() }
    var selected by remember { mutableStateOf(c.authManager.me?.profile?.streamId) }
    var saving by remember { mutableStateOf(false) }

    Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().padding(20.dp)) {
            Text("What do you study?", style = MaterialTheme.typography.headlineMedium)
            Spacer(Modifier.height(6.dp))
            Text("Your passages and technical words will match your stream. You can change it later.", color = AppColors.Muted)
            Spacer(Modifier.height(20.dp))
            if (StreamRegistry.streams.isEmpty()) {
                LaunchedEffect(Unit) { c.authManager.loadCatalog() }
                Box(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        CircularProgressIndicator()
                        Spacer(Modifier.height(12.dp))
                        TextButton(onClick = { scope.launch { c.authManager.loadCatalog() } }) { Text("Loading streams… tap to retry") }
                    }
                }
            } else LazyVerticalGrid(GridCells.Fixed(2), Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                items(StreamRegistry.streams.map { it.id to it.name }) { (id, name) ->
                    val color = AppColors.stream(id)
                    val isSel = selected == id
                    val bg by animateColorAsState(if (isSel) color.copy(alpha = 0.12f) else MaterialTheme.colorScheme.surface, label = "bg")
                    Column(
                        Modifier.aspectRatio(1.05f).clip(RoundedCornerShape(20.dp)).background(bg)
                            .border(BorderStroke(2.dp, if (isSel) color else Color.Transparent), RoundedCornerShape(20.dp))
                            .clickable { selected = id }.padding(16.dp),
                    ) {
                        Box(Modifier.clip(RoundedCornerShape(14.dp)).background(color.copy(alpha = 0.15f)).padding(10.dp)) {
                            Icon(streamIcon(id), null, tint = color)
                        }
                        Spacer(Modifier.weight(1f))
                        Text(name, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                        if (isSel) Icon(Icons.Rounded.CheckCircle, null, tint = color, modifier = Modifier.size(20.dp))
                    }
                }
            }
            Spacer(Modifier.height(12.dp))
            Button(
                onClick = {
                    val id = selected ?: return@Button
                    saving = true
                    scope.launch {
                        try {
                            if (c.authManager.me == null) c.authManager.pendingStream = id else c.authManager.setStream(id)
                            onDone()
                        } catch (e: Exception) {
                            snackbar.showSnackbar(e.friendly())
                        } finally { saving = false }
                    }
                },
                enabled = selected != null && !saving,
                modifier = Modifier.fillMaxWidth().height(56.dp), shape = RoundedCornerShape(16.dp),
            ) { Text(if (saving) "Saving…" else "Continue") }
        }
        SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter))
    }
}

/** Google one-tap via Credential Manager, returning the ID token for Better Auth. */
suspend fun googleIdToken(context: Context): String {
    if (BuildConfig.GOOGLE_SERVER_CLIENT_ID.isBlank()) throw ApiException("Google sign-in is not set up in this build.")
    val option = GetGoogleIdOption.Builder()
        .setFilterByAuthorizedAccounts(false)
        .setServerClientId(BuildConfig.GOOGLE_SERVER_CLIENT_ID)
        .setAutoSelectEnabled(false)
        .build()
    val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
    val credential = CredentialManager.create(context).getCredential(context, request).credential
    if (credential is CustomCredential && credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
        return GoogleIdTokenCredential.createFrom(credential.data).idToken
    }
    throw ApiException("Google sign-in didn't return an account. Please try again.")
}

/** Google, email code, or start as a guest. No passwords. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SignInScreen(onSignedIn: () -> Unit) {
    val c = appContainer()
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val snackbar = remember { SnackbarHostState() }
    var busy by remember { mutableStateOf(false) }
    var showEmail by remember { mutableStateOf(false) }
    val isGuest = c.authManager.me?.user?.isGuest == true

    fun run(block: suspend () -> Unit) {
        busy = true
        scope.launch {
            try { block(); onSignedIn() }
            catch (e: androidx.credentials.exceptions.GetCredentialCancellationException) { /* user closed the sheet */ }
            catch (e: Exception) { snackbar.showSnackbar(e.friendly()) }
            finally { busy = false }
        }
    }

    Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        Column(
            Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Spacer(Modifier.height(24.dp))
            Buddy(110.dp)
            Spacer(Modifier.height(20.dp))
            Text(if (isGuest) "Save your progress" else "Sign in to save your progress", style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
            Spacer(Modifier.height(8.dp))
            Text("Your levels, scores and streak stay safe, even on a new phone.", color = AppColors.Muted, textAlign = TextAlign.Center)
            Spacer(Modifier.height(32.dp))
            if (BuildConfig.GOOGLE_SERVER_CLIENT_ID.isNotBlank()) {
                Button(
                    onClick = { run { c.authManager.signInWithGoogle(googleIdToken(context)) } }, enabled = !busy,
                    modifier = Modifier.fillMaxWidth().height(56.dp), shape = RoundedCornerShape(16.dp),
                ) { Icon(Icons.Rounded.AccountCircle, null); Spacer(Modifier.width(8.dp)); Text("Continue with Google") }
                Spacer(Modifier.height(12.dp))
            }
            OutlinedButton(
                onClick = { showEmail = true }, enabled = !busy,
                modifier = Modifier.fillMaxWidth().height(56.dp), shape = RoundedCornerShape(16.dp),
            ) { Icon(Icons.Rounded.Mail, null); Spacer(Modifier.width(8.dp)); Text("Continue with email") }
            if (busy) { Spacer(Modifier.height(16.dp)); CircularProgressIndicator() }
        }
        SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter))
    }

    if (showEmail) {
        ModalBottomSheet(onDismissRequest = { showEmail = false }) {
            EmailCodeSheet(
                onError = { msg -> scope.launch { snackbar.showSnackbar(msg) } },
                onVerified = { showEmail = false; onSignedIn() },
            )
        }
    }
}

@Composable
private fun EmailCodeSheet(onError: (String) -> Unit, onVerified: () -> Unit) {
    val c = appContainer()
    val scope = rememberCoroutineScope()
    var email by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var sent by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }

    fun send() {
        if (!email.contains("@")) return
        busy = true
        scope.launch {
            try { c.repo.sendEmailCode(email); sent = true } catch (e: Exception) { onError(e.friendly()) } finally { busy = false }
        }
    }
    fun verify() {
        if (code.length != 6) return
        busy = true
        scope.launch {
            try { c.authManager.verifyEmailCode(email, code); onVerified() } catch (e: Exception) { onError(e.friendly()) } finally { busy = false }
        }
    }

    Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp).padding(bottom = 32.dp)) {
        Text(if (sent) "Enter your 6-digit code" else "Your email", style = MaterialTheme.typography.titleLarge)
        Spacer(Modifier.height(6.dp))
        Text(if (sent) "We sent it to ${email.trim()}. It expires in 10 minutes." else "We'll email you a one-time code.", color = AppColors.Muted)
        Spacer(Modifier.height(16.dp))
        if (!sent) {
            OutlinedTextField(
                value = email, onValueChange = { email = it }, singleLine = true, placeholder = { Text("you@college.edu") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email), modifier = Modifier.fillMaxWidth(),
            )
        } else {
            OutlinedTextField(
                value = code,
                onValueChange = { v -> code = v.filter { it.isDigit() }.take(6); if (code.length == 6) verify() },
                singleLine = true,
                textStyle = TextStyle(fontSize = 28.sp, letterSpacing = 12.sp, fontWeight = FontWeight.ExtraBold, textAlign = TextAlign.Center),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                modifier = Modifier.fillMaxWidth(),
            )
        }
        Spacer(Modifier.height(16.dp))
        Button(onClick = { if (sent) verify() else send() }, enabled = !busy, modifier = Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(16.dp)) {
            Text(if (busy) "Please wait…" else if (sent) "Sign in" else "Send code")
        }
        if (sent) TextButton(onClick = { sent = false; code = "" }, modifier = Modifier.align(Alignment.CenterHorizontally)) { Text("Use a different email") }
    }
}
