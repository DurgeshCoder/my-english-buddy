package com.myenglishbuddy.app.audio

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.io.File
import java.io.FileOutputStream
import java.io.RandomAccessFile
import kotlin.math.sqrt

/**
 * Records 16 kHz, mono, 16-bit PCM WAV — the format the backend's speech scoring expects.
 * Call [start] only after RECORD_AUDIO permission is granted.
 */
class WavRecorder(private val context: Context) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var job: Job? = null
    private var record: AudioRecord? = null
    private var file: File? = null
    private var startedAt = 0L

    private val _level = MutableStateFlow(0f)
    /** Voice level 0..1 for the live waveform. */
    val level: StateFlow<Float> = _level

    @SuppressLint("MissingPermission")
    fun start() {
        stopQuietly()
        val minBuf = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
        val bufSize = maxOf(minBuf, RATE / 5 * 2) // at least 200 ms
        val rec = AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, bufSize)
        check(rec.state == AudioRecord.STATE_INITIALIZED) { "Microphone is not available" }
        val out = File(context.cacheDir, "meb_${System.currentTimeMillis()}.wav")
        record = rec
        file = out
        startedAt = System.currentTimeMillis()
        rec.startRecording()
        job = scope.launch {
          try {
            FileOutputStream(out).use { fos ->
                fos.write(ByteArray(44)) // header placeholder
                val buf = ShortArray(bufSize / 2)
                val bytes = ByteArray(buf.size * 2)
                while (isActive) {
                    val n = rec.read(buf, 0, buf.size)
                    if (n <= 0) continue
                    var sum = 0.0
                    for (i in 0 until n) {
                        val s = buf[i].toInt()
                        sum += s * s
                        bytes[i * 2] = (s and 0xff).toByte()
                        bytes[i * 2 + 1] = (s shr 8 and 0xff).toByte()
                    }
                    fos.write(bytes, 0, n * 2)
                    val rms = sqrt(sum / n) / 32768.0
                    _level.value = (rms * 6).coerceIn(0.0, 1.0).toFloat()
                }
            }
          } catch (e: Exception) {
            // Recorder was released while reading, or storage failed: stop quietly, stop() reports it.
          }
        }
    }

    /** Stops and returns the WAV file and its duration in ms, or null if nothing was recorded. */
    suspend fun stop(): Pair<File, Long>? {
        val rec = record ?: return null
        val out = file ?: return null
        val duration = System.currentTimeMillis() - startedAt
        runCatching { rec.stop() }
        job?.cancel()
        job?.join()
        rec.release()
        record = null
        file = null
        _level.value = 0f
        writeHeader(out)
        return out to duration
    }

    fun stopQuietly() {
        job?.cancel()
        record?.let { runCatching { it.stop() }; it.release() }
        record = null
        file?.delete()
        file = null
        _level.value = 0f
    }

    private fun writeHeader(f: File) {
        val dataLen = f.length() - 44
        RandomAccessFile(f, "rw").use { raf ->
            raf.seek(0)
            fun str(s: String) = raf.write(s.toByteArray(Charsets.US_ASCII))
            fun int(v: Int) = raf.write(byteArrayOf(v.toByte(), (v shr 8).toByte(), (v shr 16).toByte(), (v shr 24).toByte()))
            fun short(v: Int) = raf.write(byteArrayOf(v.toByte(), (v shr 8).toByte()))
            str("RIFF"); int((36 + dataLen).toInt()); str("WAVE")
            str("fmt "); int(16); short(1); short(1); int(RATE); int(RATE * 2); short(2); short(16)
            str("data"); int(dataLen.toInt())
        }
    }

    companion object { const val RATE = 16_000 }
}
