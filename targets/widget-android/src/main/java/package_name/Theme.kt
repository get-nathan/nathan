package com.n8n.mobile

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceComposable
import androidx.glance.GlanceTheme
import androidx.glance.material3.ColorProviders

val bgApp = Color(0xFF181A1B)
val bgLevel1 = Color(0xFF1C1E1F)
val bgLevel2 = Color(0xFF26282A)
val textColor = Color(0xFFE8E6E3)
val textMuted = Color(0xFFA49B8F)
val textMuted2 = Color(0xFFB0A99F)
val white = Color(0xFFFFFFFF)
val black = Color(0xFF000000)
val infoColor = Color(0xFF5499E8)
val successColor = Color(0xFF32AD84)
val dangerColor = Color(0xFFE34562)
val warningColor = Color(0xFFFF944D)
val hrColor = Color(0xFF3A3E41)

private val LightColorPalette = lightColorScheme(
    background = bgApp,
    onSurface = textColor,
    primary = infoColor,
    error = dangerColor,
    outline = warningColor
)

private val DarkColorPalette = darkColorScheme(
    background = bgApp,
    onSurface = textColor,
    primary = infoColor,
    error = dangerColor,
    outline = warningColor
)

private val GlanceColors = ColorProviders(
    light = LightColorPalette,
    dark = DarkColorPalette
)

private val NathanTypography = Typography(
    titleLarge = TextStyle(
        fontWeight = FontWeight.Bold,
        fontSize = 24.sp,
        color = textColor
    ),
    bodyLarge = TextStyle(
        fontWeight = FontWeight.Normal,
        fontSize = 20.sp,
        color = textColor
    ),
    bodyMedium = TextStyle(
        fontWeight = FontWeight.Normal,
        fontSize = 16.sp,
        color = textColor
    )
)

@Composable
fun NathanMaterialTheme(
    darkTheme: Boolean = true,
    content: @Composable () -> Unit
) {
    val colors = if (darkTheme) DarkColorPalette else LightColorPalette

    MaterialTheme(
        colorScheme = colors,
        typography = NathanTypography,
        content = content
    )
}

@Composable
@GlanceComposable
fun NathanGlanceTheme(
    content: @Composable () -> Unit
) {
    GlanceTheme(
        colors = GlanceColors,
        content = content
    )
}
