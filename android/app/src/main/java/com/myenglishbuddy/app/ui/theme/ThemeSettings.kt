package com.myenglishbuddy.app.ui.theme

import android.content.Context
import android.content.SharedPreferences
import android.content.res.Configuration
import android.os.Build
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color

enum class ThemeMode(val label: String) { SYSTEM("System"), LIGHT("Light"), DARK("Dark") }

/**
 * Accent colours a learner can pick. Each has a light-mode and a dark-mode tone; both keep
 * white text readable because buttons, the hero card and the mic use white on the accent.
 */
enum class AccentTheme(val label: String, val light: Color, val dark: Color) {
    VIOLET("Violet", Color(0xFF5B4BF5), Color(0xFF7A6CFF)),
    OCEAN("Ocean", Color(0xFF0A6FC2), Color(0xFF2F8FE0)),
    EMERALD("Emerald", Color(0xFF0B7F5B), Color(0xFF1C9C70)),
    SUNSET("Sunset", Color(0xFFD9480F), Color(0xFFEC6A32)),
    ROSE("Rose", Color(0xFFC72D66), Color(0xFFE0487F)),
    GRAPHITE("Graphite", Color(0xFF2F2F35), Color(0xFF5C5C66)),
}

/**
 * The learner's appearance choices, saved on the device. Values are Compose state, so every
 * screen (and Canvas drawing) that reads a colour updates as soon as a choice changes.
 */
object ThemeState {
    var mode by mutableStateOf(ThemeMode.SYSTEM)
        private set
    var accent by mutableStateOf(AccentTheme.VIOLET)
        private set
    var pureBlack by mutableStateOf(false)
        private set
    var dynamicColor by mutableStateOf(false)
        private set

    /** Set by MainActivity from the system setting (the activity restarts when it changes). */
    var systemDark by mutableStateOf(false)

    val isDark: Boolean get() = when (mode) {
        ThemeMode.SYSTEM -> systemDark
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
    }

    /** Material You colours from the wallpaper (Android 12+). */
    val dynamicAvailable: Boolean get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S

    private var prefs: SharedPreferences? = null
    private var dynamicBrand: Color? = null

    fun init(context: Context) {
        val p = context.getSharedPreferences("meb_theme", Context.MODE_PRIVATE)
        prefs = p
        mode = runCatching { ThemeMode.valueOf(p.getString("mode", null) ?: "SYSTEM") }.getOrDefault(ThemeMode.SYSTEM)
        accent = runCatching { AccentTheme.valueOf(p.getString("accent", null) ?: "VIOLET") }.getOrDefault(AccentTheme.VIOLET)
        pureBlack = p.getBoolean("pure_black", false)
        dynamicColor = p.getBoolean("dynamic", false) && dynamicAvailable
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            dynamicBrand = runCatching { dynamicLightColorScheme(context).primary }.getOrNull()
        }
        systemDark = isNight(context)
    }

    fun isNight(context: Context) =
        (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES

    fun chooseMode(v: ThemeMode) { mode = v; prefs?.edit()?.putString("mode", v.name)?.apply() }
    fun chooseAccent(v: AccentTheme) {
        accent = v
        if (dynamicColor) chooseDynamicColor(false)
        prefs?.edit()?.putString("accent", v.name)?.apply()
    }
    fun choosePureBlack(v: Boolean) { pureBlack = v; prefs?.edit()?.putBoolean("pure_black", v)?.apply() }
    fun chooseDynamicColor(v: Boolean) {
        dynamicColor = v && dynamicAvailable && dynamicBrand != null
        prefs?.edit()?.putBoolean("dynamic", dynamicColor)?.apply()
    }

    /** The accent in use right now. */
    val brand: Color get() {
        val d = dynamicBrand
        if (dynamicColor && d != null) return d
        return if (isDark) accent.dark else accent.light
    }
}
