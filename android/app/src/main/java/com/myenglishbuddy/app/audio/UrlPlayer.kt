package com.myenglishbuddy.app.audio

import android.content.Context
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

/** Small ExoPlayer wrapper for AI audio. Use on the main thread. */
class UrlPlayer(context: Context) {
    val player: ExoPlayer = ExoPlayer.Builder(context).build()

    val positionMs: Long get() = player.currentPosition

    fun setSpeed(speed: Float) { player.playbackParameters = PlaybackParameters(speed) }

    /** Plays [url] and returns true when it reached the end, false if it was stopped. */
    suspend fun playToEnd(url: String, speed: Float = 1f): Boolean {
        player.setMediaItem(MediaItem.fromUri(url))
        player.playbackParameters = PlaybackParameters(speed)
        player.prepare()
        player.play()
        return suspendCancellableCoroutine { cont ->
            val listener = object : Player.Listener {
                override fun onPlaybackStateChanged(state: Int) {
                    if (state == Player.STATE_ENDED || state == Player.STATE_IDLE) {
                        player.removeListener(this)
                        if (cont.isActive) cont.resume(state == Player.STATE_ENDED)
                    }
                }
            }
            player.addListener(listener)
            cont.invokeOnCancellation { player.removeListener(listener); player.stop() }
        }
    }

    fun playOnce(url: String) {
        player.setMediaItem(MediaItem.fromUri(url))
        player.prepare()
        player.play()
    }

    fun stop() { player.stop() }
    fun release() { player.release() }
}
