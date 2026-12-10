package com.myenglishbuddy.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Design tokens from the PRD's "Design and UI" section. */
object AppColors {
    val Brand = Color(0xFF5B4BF5)
    val BrandDark = Color(0xFF3F31C9)
    val Accent = Color(0xFFFFB020)
    val Correct = Color(0xFF22B07D)
    val Practise = Color(0xFFFF6B5E) // coral, not harsh red
    val PractiseText = Color(0xFFC2410C)
    val PractiseBg = Color(0xFFFFE9E6)
    val Progress = Color(0xFFFFA928)
    val Locked = Color(0xFFB8BCCB)
    val Ink = Color(0xFF1C1B33)
    val Muted = Color(0xFF6E7191)
    val Surface = Color(0xFFF6F5FF)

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

private val LightColors = lightColorScheme(
    primary = AppColors.Brand,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFE6E3FF),
    onPrimaryContainer = AppColors.BrandDark,
    secondary = AppColors.Accent,
    background = AppColors.Surface,
    surface = Color.White,
    surfaceContainer = Color.White,
    onSurface = AppColors.Ink,
    onSurfaceVariant = AppColors.Muted,
)

private val DarkColors = darkColorScheme(
    primary = Color(0xFF8F84FF),
    onPrimary = Color.White,
    primaryContainer = Color(0xFF2E2770),
    secondary = AppColors.Accent,
    background = Color(0xFF0E0D1F),
    surface = Color(0xFF1B1A33),
    surfaceContainer = Color(0xFF1B1A33),
)

@Composable
fun MebTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = if (isSystemInDarkTheme()) DarkColors else LightColors,
        typography = AppTypography,
        shapes = Shapes(
            small = RoundedCornerShape(12.dp),
            medium = RoundedCornerShape(16.dp),
            large = RoundedCornerShape(20.dp),
        ),
        content = content,
    )
}
