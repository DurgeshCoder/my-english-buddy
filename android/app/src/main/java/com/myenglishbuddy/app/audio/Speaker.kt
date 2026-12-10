package com.myenglishbuddy.app.audio

import android.content.Context
import android.speech.tts.TextToSpeech
import java.util.Locale

/** On-device text-to-speech for the coach's prompts (free, works offline). */
class Speaker(context: Context) {
    private var ready = false
    private val tts: TextToSpeech = TextToSpeech(context.applicationContext) { status ->
        if (status == TextToSpeech.SUCCESS) ready = true
    }

    fun say(text: String) {
        if (!ready) return
        val indian = Locale("en", "IN")
        tts.language = if (tts.isLanguageAvailable(indian) >= TextToSpeech.LANG_AVAILABLE) indian else Locale.US
        tts.setSpeechRate(0.92f)
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "meb")
    }

    fun stop() { tts.stop() }
}
