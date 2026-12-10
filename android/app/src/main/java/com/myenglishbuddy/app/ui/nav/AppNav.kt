package com.myenglishbuddy.app.ui.nav

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Insights
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Insights
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.MicNone
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.launch
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.myenglishbuddy.app.data.AuthState
import com.myenglishbuddy.app.ui.components.ErrorView
import com.myenglishbuddy.app.ui.components.LoadingView
import com.myenglishbuddy.app.ui.components.appContainer
import com.myenglishbuddy.app.ui.home.HomeScreen
import com.myenglishbuddy.app.ui.onboarding.SignInScreen
import com.myenglishbuddy.app.ui.onboarding.StreamPickerScreen
import com.myenglishbuddy.app.ui.onboarding.WelcomeScreen
import com.myenglishbuddy.app.ui.profile.ProfileScreen
import com.myenglishbuddy.app.ui.progress.ProgressScreen
import com.myenglishbuddy.app.ui.reading.ReadingResultScreen
import com.myenglishbuddy.app.ui.reading.ReadingScreen
import com.myenglishbuddy.app.ui.speaking.SpeakingScreen

/** Root: picks onboarding, stream picker or the main app from the auth state. */
@Composable
fun AppRoot() {
    val c = appContainer()
    val auth by c.authManager.state.collectAsState()
    val scope = rememberCoroutineScope()
    LaunchedEffect(Unit) { c.authManager.load() }
    when (val a = auth) {
        AuthState.Loading -> LoadingView("Opening My English Buddy…")
        is AuthState.Failed -> ErrorView(a.message) { scope.launch { c.authManager.load() } }
        AuthState.SignedOut -> OnboardingNav()
        is AuthState.SignedIn -> if (a.me.profile.streamId == null) StreamPickerScreen(onDone = {}) else MainNav()
    }
}

@Composable
private fun OnboardingNav() {
    val nav = rememberNavController()
    NavHost(nav, startDestination = "welcome") {
        composable("welcome") { WelcomeScreen(onStart = { nav.navigate("stream") }, onHaveAccount = { nav.navigate("signin") }) }
        composable("stream") { StreamPickerScreen(onDone = { nav.navigate("signin") }) }
        // Signing in changes the auth state; AppRoot then shows the main app.
        composable("signin") { SignInScreen(onSignedIn = {}) }
    }
}

private data class Tab(val route: String, val label: String, val icon: ImageVector, val selectedIcon: ImageVector)

private val tabs = listOf(
    Tab("home", "Home", Icons.Outlined.Home, Icons.Rounded.Home),
    Tab("speak", "Speak", Icons.Rounded.MicNone, Icons.Rounded.Mic),
    Tab("progress", "Progress", Icons.Outlined.Insights, Icons.Rounded.Insights),
    Tab("profile", "Profile", Icons.Outlined.Person, Icons.Rounded.Person),
)

private fun NavHostController.switchTab(route: String) = navigate(route) {
    popUpTo(graph.findStartDestination().id) { saveState = true }
    launchSingleTop = true
    restoreState = true
}

@Composable
private fun MainNav() {
    val nav = rememberNavController()
    val entry by nav.currentBackStackEntryAsState()
    val route = entry?.destination?.route
    val showBar = tabs.any { it.route == route }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            if (showBar) NavigationBar {
                tabs.forEach { t ->
                    val selected = route == t.route
                    NavigationBarItem(
                        selected = selected,
                        onClick = { nav.switchTab(t.route) },
                        icon = { Icon(if (selected) t.selectedIcon else t.icon, t.label) },
                        label = { Text(t.label) },
                    )
                }
            }
        },
    ) { pad ->
        Box(Modifier.fillMaxSize().padding(pad).consumeWindowInsets(pad)) {
            NavHost(nav, startDestination = "home") {
                composable("home") { HomeScreen(onRead = { nav.navigate("read/$it") }, onSpeak = { nav.switchTab("speak") }) }
                composable("speak") { SpeakingScreen() }
                composable("progress") { ProgressScreen(onContinue = { nav.navigate("read/$it") }) }
                composable("profile") { ProfileScreen(onChangeStream = { nav.navigate("stream") }, onSaveProgress = { nav.navigate("signin") }) }
                composable("read/{level}", arguments = listOf(navArgument("level") { type = NavType.IntType })) { e ->
                    val level = e.arguments?.getInt("level") ?: 1
                    ReadingScreen(level, onBack = { nav.popBackStack() }, onFinished = {
                        nav.navigate("result/$level") { popUpTo("read/{level}") { inclusive = true } }
                    })
                }
                composable("result/{level}", arguments = listOf(navArgument("level") { type = NavType.IntType })) { e ->
                    val level = e.arguments?.getInt("level") ?: 1
                    ReadingResultScreen(
                        level,
                        onHome = { nav.switchTab("home") },
                        onOpenLevel = { l -> nav.navigate("read/$l") { popUpTo("result/{level}") { inclusive = true } } },
                    )
                }
                composable("stream") { StreamPickerScreen(onDone = { nav.popBackStack() }) }
                composable("signin") { SignInScreen(onSignedIn = { nav.switchTab("home") }) }
            }
        }
    }
}
