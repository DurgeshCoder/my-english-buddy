package com.myenglishbuddy.app.ui.components

import android.app.Application
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.myenglishbuddy.app.AppContainer
import com.myenglishbuddy.app.MebApp
import com.myenglishbuddy.app.data.ApiException

sealed interface UiState<out T> {
    data object Loading : UiState<Nothing>
    data class Error(val message: String) : UiState<Nothing>
    data class Data<T>(val value: T) : UiState<T>
}

/** Text for the learner. Server messages are already written for people; anything else gets a calm default. */
fun Throwable.friendly(): String = when (this) {
    is ApiException -> message ?: "Something went wrong. Please try again."
    is SecurityException -> "Microphone permission is needed to record."
    is IllegalStateException -> if (message?.contains("Microphone", ignoreCase = true) == true) message!! else "Something went wrong. Please try again."
    else -> "Something went wrong. Please try again."
}

/** Access the app's dependency container from a composable. */
@Composable
fun appContainer(): AppContainer = (LocalContext.current.applicationContext as Application as MebApp).container

/** Creates a ViewModel with access to the container (no DI framework). */
@Composable
inline fun <reified VM : ViewModel> containerViewModel(key: String? = null, crossinline create: (AppContainer) -> VM): VM {
    val c = appContainer()
    return viewModel(key = key, factory = viewModelFactory { initializer { create(c) } })
}
