package com.myenglishbuddy.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.Modifier
import com.myenglishbuddy.app.ui.nav.AppRoot
import com.myenglishbuddy.app.ui.theme.MebTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MebTheme {
                Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) { AppRoot() }
            }
        }
    }
}
