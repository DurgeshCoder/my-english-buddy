package com.myenglishbuddy.app.data

import android.content.Context
import com.myenglishbuddy.app.ui.theme.StreamRegistry
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

sealed interface AuthState {
    data object Loading : AuthState
    data object SignedOut : AuthState
    data class SignedIn(val me: MeResponse) : AuthState
    data class Failed(val message: String) : AuthState
}

/** The signed-in learner. Screens observe [state]; sign-in methods update it. */
class AuthManager(context: Context, private val repo: Repository, private val session: SessionStore) {
    private val prefs = context.getSharedPreferences("meb_prefs", Context.MODE_PRIVATE)
    private val _state = MutableStateFlow<AuthState>(AuthState.Loading)
    val state: StateFlow<AuthState> = _state.asStateFlow()

    /** Bumped after practice or profile changes so screens reload. */
    private val _version = MutableStateFlow(0)
    val dataVersion: StateFlow<Int> = _version.asStateFlow()
    fun dataChanged() { _version.value++ }

    val me: MeResponse? get() = (state.value as? AuthState.SignedIn)?.me

    /** Loads streams and pricing (public) so onboarding can show them. */
    suspend fun loadCatalog() {
        runCatching { repo.catalog() }.onSuccess {
            StreamRegistry.update(it.streams, it.pricing)
        }
    }

    suspend fun load(): Unit = coroutineScope {
        // Streams load alongside sign-in so a slow network doesn't hold the splash screen.
        launch { loadCatalog() }
        if (!session.hasSession) { _state.value = AuthState.SignedOut; return@coroutineScope }
        _state.value = AuthState.Loading
        _state.value = try {
            AuthState.SignedIn(repo.me())
        } catch (e: ApiException) {
            if (e.status == 401) { session.clear(); AuthState.SignedOut } else AuthState.Failed(e.message ?: "Error")
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            AuthState.Failed("Something went wrong. Please try again.")
        }
    }

    /** Stream chosen during onboarding, before an account exists. */
    var pendingStream: String?
        get() = prefs.getString("pending_stream", null)
        set(v) { prefs.edit().putString("pending_stream", v).apply() }

    private suspend fun afterSignIn(signIn: suspend () -> Unit) {
        signIn()
        var me = repo.me()
        val pending = pendingStream
        if (pending != null && me.profile.streamId == null) {
            repo.updateProfile(streamId = pending)
            me = repo.me()
        }
        _state.value = AuthState.SignedIn(me)
        dataChanged()
    }

    suspend fun verifyEmailCode(email: String, otp: String) = afterSignIn { repo.verifyEmailCode(email, otp) }
    suspend fun signInWithGoogle(idToken: String) = afterSignIn { repo.signInWithGoogleIdToken(idToken) }

    suspend fun setStream(streamId: String) {
        repo.updateProfile(streamId = streamId)
        _state.value = AuthState.SignedIn(repo.me())
        dataChanged()
    }

    suspend fun refreshMe() {
        runCatching { repo.me() }.onSuccess { _state.value = AuthState.SignedIn(it) }
    }

    suspend fun signOut() { repo.signOut(); _state.value = AuthState.SignedOut }
    suspend fun deleteAccount() { repo.deleteAccount(); _state.value = AuthState.SignedOut }

    fun onUnauthorized() {
        if (_state.value is AuthState.SignedIn) { session.clear(); _state.value = AuthState.SignedOut }
    }
}
