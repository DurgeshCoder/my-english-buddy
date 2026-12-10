# My English Buddy — Android app (Kotlin + Jetpack Compose)

Native Android app. Min Android 8.0 (API 26), target API 35.

```
app/src/main/java/com/myenglishbuddy/app/
  MebApp.kt, MainActivity.kt   App entry and a small dependency container (no DI framework)
  data/                         ApiClient (OkHttp + bearer token), Models (kotlinx.serialization), Repository, AuthManager, SessionStore (encrypted)
  audio/                        WavRecorder (16 kHz mono WAV), UrlPlayer (Media3 ExoPlayer), Speaker (on-device TTS)
  ui/theme                      Colours, stream accents, typography
  ui/components                 Buddy mascot, score ring, mic button, waveform, chips, confetti, loading/error views
  ui/nav                        Auth-aware root + bottom navigation (Home, Speak, Progress, Profile)
  ui/onboarding                 Welcome, stream picker, sign-in (Google via Credential Manager, email code, guest)
  ui/home, ui/reading, ui/speaking, ui/progress, ui/profile
```

Libraries: Compose Material 3, Navigation Compose, Lifecycle ViewModel, OkHttp, kotlinx.serialization, Media3, Coil, Credential Manager + Google ID, AndroidX Security.

Run: see `../SETUP.md` section 3.
