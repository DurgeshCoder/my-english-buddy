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

fun Throwable.friendly(): String = (this as? ApiException)?.message ?: message ?: "Something went wrong. Please try again."

/** Access the app's dependency container from a composable. */
@Composable
fun appContainer(): AppContainer = (LocalContext.current.applicationContext as Application as MebApp).container

/** Creates a ViewModel with access to the container (no DI framework). */
@Composable
inline fun <reified VM : ViewModel> containerViewModel(key: String? = null, crossinline create: (AppContainer) -> VM): VM {
    val c = appContainer()
    return viewModel(key = key, factory = viewModelFactory { initializer { create(c) } })
}
