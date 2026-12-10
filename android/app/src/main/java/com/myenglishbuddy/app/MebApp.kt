package com.myenglishbuddy.app

import android.app.Application
import com.myenglishbuddy.app.audio.Speaker
import com.myenglishbuddy.app.data.ApiClient
import com.myenglishbuddy.app.data.AuthManager
import com.myenglishbuddy.app.data.ReadingResult
import com.myenglishbuddy.app.data.Repository
import com.myenglishbuddy.app.data.SessionStore

/** Simple manual dependency container (no DI framework needed at this size). */
class AppContainer(app: Application) {
    val appContext: android.content.Context = app
    val session = SessionStore(app)
    private var auth: AuthManager? = null
    val api = ApiClient(BuildConfig.API_BASE_URL, session) { auth?.onUnauthorized() }
    val repo = Repository(api, session)
    val authManager = AuthManager(app, repo, session).also { auth = it }
    val speaker = Speaker(app)

    /** Hands the last reading result to the result screen. */
    var lastReadingResult: ReadingResult? = null
}

class MebApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        com.myenglishbuddy.app.ui.theme.ThemeState.init(this)
        container = AppContainer(this)
    }
}
