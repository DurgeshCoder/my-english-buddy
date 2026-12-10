package com.myenglishbuddy.app.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.Apartment
import androidx.compose.material.icons.rounded.Biotech
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Balance
import androidx.compose.material.icons.rounded.BusinessCenter
import androidx.compose.material.icons.rounded.Calculate
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.Eco
import androidx.compose.material.icons.rounded.Flight
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Memory
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.Public
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.PrecisionManufacturing
import androidx.compose.material.icons.rounded.School
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.myenglishbuddy.app.data.Pricing
import com.myenglishbuddy.app.data.StreamDto
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * Colour tokens. They follow the learner's theme (light/dark, accent, pure black), so use them
 * instead of fixed colours. Reads are Compose state, so screens and Canvas drawing update live.
 */
object AppColors {
    private val dark get() = ThemeState.isDark
    private val black get() = ThemeState.isDark && ThemeState.pureBlack

    val Brand: Color get() = ThemeState.brand
    val BrandDark: Color get() = lerp(Brand, Color.Black, 0.22f)
    /** Soft tinted background for brand chips and banners. */
    val BrandSoft: Color get() = Brand.copy(alpha = if (dark) 0.22f else 0.10f).compositeOver(Card)
    val Accent: Color get() = if (dark) Color(0xFFFFBF3C) else Color(0xFFFFB020)
    val AccentSoft: Color get() = if (dark) Color(0xFF3A2C10) else Color(0xFFFFF1DC)
    val AccentText: Color get() = if (dark) Color(0xFFFFC866) else Color(0xFFB45F00)
    val Correct: Color get() = if (dark) Color(0xFF34C98F) else Color(0xFF16A06E)
    val Practise: Color get() = if (dark) Color(0xFFFF7D70) else Color(0xFFF2584A) // coral, not harsh red
    val PractiseText: Color get() = if (dark) Color(0xFFFFA494) else Color(0xFFC2410C)
    val PractiseBg: Color get() = if (dark) Color(0xFF3B201C) else Color(0xFFFFE9E6)
    val Progress: Color get() = if (dark) Color(0xFFFFB547) else Color(0xFFF59E0B)
    val Locked: Color get() = if (dark) Color(0xFF55555E) else Color(0xFFBDBDC7)
    val Ink: Color get() = if (dark) Color(0xFFF2F2F4) else Color(0xFF18181C)
    val Muted: Color get() = if (dark) Color(0xFFA0A0AB) else Color(0xFF666673)
    /** Screen background. */
    val Surface: Color get() = when { black -> Color.Black; dark -> Color(0xFF111113); else -> Color(0xFFF6F6F8) }
    /** Card background. */
    val Card: Color get() = when { black -> Color(0xFF0F0F11); dark -> Color(0xFF1B1B1F); else -> Color.White }
    val CardHigh: Color get() = when { black -> Color(0xFF18181B); dark -> Color(0xFF242429); else -> Color(0xFFF1F1F4) }
    val Outline: Color get() = if (dark) Color(0xFF34343B) else Color(0xFFE3E3E8)

    /** Stream accent colour from the admin-managed list. */
    fun stream(id: String?): Color = StreamRegistry.find(id)?.let { parseHex(it.accentColor) } ?: Brand
}

private fun parseHex(hex: String): Color? = runCatching {
    Color(android.graphics.Color.parseColor(if (hex.startsWith("#")) hex else "#$hex"))
}.getOrNull()

/**
 * Streams and pricing loaded from the backend (/api/v1/catalog and /api/v1/home), so streams
 * added or edited in the admin dashboard appear in the app without an update.
 */
object StreamRegistry {
    val streams = mutableStateListOf<StreamDto>()
    var pricing by mutableStateOf(Pricing())

    fun update(list: List<StreamDto>, newPricing: Pricing? = null) {
        if (list.isNotEmpty()) {
            streams.clear()
            streams.addAll(list.sortedWith(compareBy({ it.sortOrder }, { it.name })))
        }
        newPricing?.let { pricing = it }
    }

    fun find(id: String?): StreamDto? = streams.firstOrNull { it.id == id }
    fun name(id: String?): String? = find(id)?.name
}

/** Icon keys match the admin's icon picker. */
fun streamIconFor(key: String?): ImageVector = when (key) {
    "cpu" -> Icons.Rounded.Memory
    "cog" -> Icons.Rounded.PrecisionManufacturing
    "zap" -> Icons.Rounded.Bolt
    "dna" -> Icons.Rounded.Biotech
    "building" -> Icons.Rounded.Apartment
    "briefcase" -> Icons.Rounded.BusinessCenter
    "flask" -> Icons.Rounded.Science
    "code" -> Icons.Rounded.Code
    "globe" -> Icons.Rounded.Public
    "leaf" -> Icons.Rounded.Eco
    "stethoscope" -> Icons.Rounded.MedicalServices
    "scale" -> Icons.Rounded.Balance
    "palette" -> Icons.Rounded.Palette
    "calculator" -> Icons.Rounded.Calculate
    "plane" -> Icons.Rounded.Flight
    "book" -> Icons.AutoMirrored.Rounded.MenuBook
    else -> Icons.Rounded.School
}

fun streamIcon(id: String?): ImageVector = streamIconFor(StreamRegistry.find(id)?.icon)

private val Rounded = FontFamily.SansSerif

private val AppTypography = Typography(
    displaySmall = TextStyle(fontFamily = Rounded, fontWeight = FontWeight.ExtraBold, fontSize = 34.sp, lineHeight = 40.sp),
    headlineMedium = TextStyle(fontFamily = Rounded, fontWeight = FontWeight.ExtraBold, fontSize = 28.sp, lineHeight = 34.sp),
    headlineSmall = TextStyle(fontFamily = Rounded, fontWeight = FontWeight.ExtraBold, fontSize = 24.sp, lineHeight = 30.sp),
    titleLarge = TextStyle(fontFamily = Rounded, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp, lineHeight = 26.sp),
    titleMedium = TextStyle(fontFamily = Rounded, fontWeight = FontWeight.Bold, fontSize = 16.sp, lineHeight = 22.sp),
    bodyLarge = TextStyle(fontSize = 16.sp, lineHeight = 24.sp),
    bodyMedium = TextStyle(fontSize = 14.sp, lineHeight = 20.sp),
    labelLarge = TextStyle(fontWeight = FontWeight.Bold, fontSize = 15.sp),
)

private fun lightScheme() = lightColorScheme(
    primary = AppColors.Brand,
    onPrimary = Color.White,
    primaryContainer = AppColors.BrandSoft,
    onPrimaryContainer = AppColors.BrandDark,
    secondary = AppColors.Accent,
    onSecondary = Color(0xFF2B1D00),
    secondaryContainer = AppColors.BrandSoft, // nav bar indicator, tonal buttons, chips
    onSecondaryContainer = AppColors.Brand,
    tertiary = AppColors.Correct,
    onTertiary = Color.White,
    inverseSurface = AppColors.Ink,
    inverseOnSurface = AppColors.Card,
    inversePrimary = AppColors.BrandSoft,
    scrim = Color.Black,
    background = AppColors.Surface,
    onBackground = AppColors.Ink,
    surface = AppColors.Card,
    onSurface = AppColors.Ink,
    surfaceVariant = AppColors.CardHigh,
    onSurfaceVariant = AppColors.Muted,
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = AppColors.Card,
    surfaceContainer = AppColors.Card,
    surfaceContainerHigh = AppColors.CardHigh,
    surfaceContainerHighest = AppColors.Card, // filled Cards use this
    outline = AppColors.Outline,
    outlineVariant = AppColors.Outline,
    error = AppColors.Practise,
)

private fun darkScheme() = darkColorScheme(
    primary = AppColors.Brand,
    onPrimary = Color.White,
    primaryContainer = AppColors.BrandSoft,
    onPrimaryContainer = AppColors.Ink,
    secondary = AppColors.Accent,
    onSecondary = Color(0xFF2B1D00),
    secondaryContainer = AppColors.BrandSoft, // nav bar indicator, tonal buttons, chips
    onSecondaryContainer = AppColors.Brand,
    tertiary = AppColors.Correct,
    onTertiary = Color.White,
    inverseSurface = AppColors.Ink,
    inverseOnSurface = AppColors.Card,
    inversePrimary = AppColors.BrandSoft,
    scrim = Color.Black,
    background = AppColors.Surface,
    onBackground = AppColors.Ink,
    surface = AppColors.Card,
    onSurface = AppColors.Ink,
    surfaceVariant = AppColors.CardHigh,
    onSurfaceVariant = AppColors.Muted,
    surfaceContainerLowest = AppColors.Surface,
    surfaceContainerLow = AppColors.Card,
    surfaceContainer = AppColors.Card,
    surfaceContainerHigh = AppColors.CardHigh,
    surfaceContainerHighest = AppColors.Card, // filled Cards use this
    outline = AppColors.Outline,
    outlineVariant = AppColors.Outline,
    error = AppColors.Practise,
)

@Composable
fun MebTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = if (ThemeState.isDark) darkScheme() else lightScheme(),
        typography = AppTypography,
        shapes = Shapes(
            extraSmall = RoundedCornerShape(8.dp),
            small = RoundedCornerShape(12.dp),
            medium = RoundedCornerShape(16.dp),
            large = RoundedCornerShape(22.dp),
            extraLarge = RoundedCornerShape(28.dp),
        ),
        content = content,
    )
}
