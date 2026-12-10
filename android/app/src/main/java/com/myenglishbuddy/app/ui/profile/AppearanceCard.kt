package com.myenglishbuddy.app.ui.profile

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.PhoneAndroid
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.myenglishbuddy.app.ui.theme.AccentTheme
import com.myenglishbuddy.app.ui.theme.AppColors
import com.myenglishbuddy.app.ui.theme.ThemeMode
import com.myenglishbuddy.app.ui.theme.ThemeState

/** Theme picker: light / dark / system, accent colour, pure black and wallpaper colours. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AppearanceCard() {
    Card(shape = RoundedCornerShape(20.dp)) {
        Column(Modifier.padding(16.dp)) {
            Text("Theme", fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(10.dp))
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                ThemeMode.entries.forEachIndexed { i, m ->
                    SegmentedButton(
                        selected = ThemeState.mode == m,
                        onClick = { ThemeState.chooseMode(m) },
                        shape = SegmentedButtonDefaults.itemShape(i, ThemeMode.entries.size),
                        icon = {
                            Icon(
                                when (m) {
                                    ThemeMode.SYSTEM -> Icons.Rounded.PhoneAndroid
                                    ThemeMode.LIGHT -> Icons.Rounded.LightMode
                                    ThemeMode.DARK -> Icons.Rounded.DarkMode
                                },
                                null, Modifier.size(SegmentedButtonDefaults.IconSize),
                            )
                        },
                    ) { Text(m.label) }
                }
            }

            Spacer(Modifier.height(18.dp))
            Text("Accent colour", fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(10.dp))
            Row(
                Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                AccentTheme.entries.forEach { a ->
                    val selected = !ThemeState.dynamicColor && ThemeState.accent == a
                    Swatch(a.label, if (ThemeState.isDark) a.dark else a.light, selected) { ThemeState.chooseAccent(a) }
                }
            }

            if (ThemeState.dynamicAvailable) {
                Spacer(Modifier.height(12.dp))
                HorizontalDivider()
                SwitchRow(
                    title = "Wallpaper colours",
                    subtitle = "Use your phone's Material You colour",
                    checked = ThemeState.dynamicColor,
                    onChange = { ThemeState.chooseDynamicColor(it) },
                )
            }
            HorizontalDivider()
            SwitchRow(
                title = "Pure black",
                subtitle = if (ThemeState.isDark) "Darker screens, saves battery on AMOLED phones" else "Works when the dark theme is on",
                checked = ThemeState.pureBlack,
                enabled = ThemeState.isDark,
                onChange = { ThemeState.choosePureBlack(it) },
            )
        }
    }
}

@Composable
private fun Swatch(label: String, color: Color, selected: Boolean, onClick: () -> Unit) {
    val ring by animateColorAsState(if (selected) color else Color.Transparent, label = "ring")
    val inner by animateDpAsState(if (selected) 34.dp else 40.dp, label = "inner")
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.clickable(onClick = onClick)) {
        Box(Modifier.size(46.dp).border(2.dp, ring, CircleShape), contentAlignment = Alignment.Center) {
            Box(Modifier.size(inner).clip(CircleShape).background(color), contentAlignment = Alignment.Center) {
                if (selected) Icon(Icons.Rounded.Check, null, tint = Color.White, modifier = Modifier.size(18.dp))
            }
        }
        Spacer(Modifier.height(4.dp))
        Text(label, fontSize = 11.sp, color = if (selected) MaterialTheme.colorScheme.onSurface else AppColors.Muted)
    }
}

@Composable
private fun SwitchRow(title: String, subtitle: String, checked: Boolean, enabled: Boolean = true, onChange: (Boolean) -> Unit) {
    Row(
        Modifier.fillMaxWidth().clickable(enabled = enabled) { onChange(!checked) }.padding(vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(title, fontWeight = FontWeight.SemiBold, color = if (enabled) MaterialTheme.colorScheme.onSurface else AppColors.Muted)
            Text(subtitle, fontSize = 12.sp, color = AppColors.Muted)
        }
        Spacer(Modifier.width(12.dp))
        Switch(checked = checked, onCheckedChange = onChange, enabled = enabled)
    }
}
