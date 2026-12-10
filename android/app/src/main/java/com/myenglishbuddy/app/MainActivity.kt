package com.myenglishbuddy.app

import android.graphics.Color as AndroidColor
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import com.myenglishbuddy.app.ui.nav.AppRoot
import com.myenglishbuddy.app.ui.theme.AppColors
import com.myenglishbuddy.app.ui.theme.MebTheme
import com.myenglishbuddy.app.ui.theme.ThemeState

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // The activity restarts when the system switches light/dark, so this stays current.
        ThemeState.systemDark = ThemeState.isNight(this)
        enableEdgeToEdge()
        setContent {
            val dark = ThemeState.isDark
            // Status and navigation bar icons follow the app's theme, not only the system's.
            DisposableEffect(dark) {
                val style = if (dark) SystemBarStyle.dark(AndroidColor.TRANSPARENT)
                else SystemBarStyle.light(AndroidColor.TRANSPARENT, AndroidColor.TRANSPARENT)
                enableEdgeToEdge(statusBarStyle = style, navigationBarStyle = style)
                onDispose {}
            }
            MebTheme {
                val bg by animateColorAsState(AppColors.Surface, tween(300), label = "bg")
                // Surface (not a plain Box) so text everywhere gets the right colour in dark mode.
                Surface(Modifier.fillMaxSize(), color = bg, contentColor = MaterialTheme.colorScheme.onBackground) { AppRoot() }
            }
        }
    }
}
