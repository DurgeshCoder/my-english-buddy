# My English Buddy — setup guide

This folder has two projects:

| Folder | What it is |
| --- | --- |
| `backend/` | Next.js 16 app: the API for the mobile app (`/api/v1/*`, `/api/auth/*`) and the admin dashboard (`/admin`). Uses **Neon** for everything it stores: Postgres, Managed Better Auth (sign-in) and Object Storage (files); plus Azure AI Speech and OpenAI. |
| `android/` | Native Android app (Kotlin + Jetpack Compose): onboarding, sign-in, Home, Reading Studio, Speaking Studio, Progress, Profile. |

Not built yet, on purpose: **payments** (Rs.21 per level / Rs.99 per month). Until that module exists, Levels 1–3 are free and admins open higher levels for a learner from **Admin → Learners → a learner → Level access**. For testing you can set `UNLOCK_ALL_LEVELS=true`.

---

## 1. Accounts and keys you need

Copy `backend/.env.example` to `backend/.env` and fill it in.

### Neon: database, sign-in and file storage (one project)
1. Create a Neon project in **AWS Asia Pacific (Singapore)** (`aws-ap-southeast-1`). Object Storage is available there.
2. **Database:** Neon console → **Connect** → copy the connection strings into `DATABASE_URL` and `DATABASE_URL_POOLED`.
3. **Auth (Managed Better Auth):** Neon console → **Auth** → enable it on your branch.
   - Copy the **Auth URL** into `NEON_AUTH_BASE_URL`.
   - Turn on the **Email OTP** sign-in method. Neon sends the 6-digit codes itself (shared sender while testing; add your own SMTP in Auth settings before launch).
   - Under **Trusted domains**, add your backend URL: `http://localhost:3000` now, your real https URL later. Put the same URL in `APP_URL`.
   - `NEON_AUTH_COOKIE_SECRET`: run `openssl rand -base64 32` and paste the result.
   - Optional **Google**: enable Google in Auth settings with **your own** Google OAuth client (Neon's shared Google credentials are for testing only). Native Android Google sign-in sends a Google ID token; if Neon rejects it, use email sign-in.
4. **Object Storage:** Neon console → **Storage** → create a bucket and a credential (or run `neon env pull`). Fill in `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `S3_BUCKET`.
   - The bucket can stay **private**: the backend sends the app signed links that expire after 24 hours. If you make the bucket `public_read`, set `STORAGE_PUBLIC=true` to use plain URLs.
   - Keep `STORE_RECORDINGS=false` to start (saves space).
5. `ADMIN_EMAILS`: your email. The first time you sign in to `/admin` with it, you become an admin.

### Azure AI Speech (pronunciation scoring + AI read-aloud voice)
1. Azure portal → create a **Speech** resource (region **Central India**).
2. **Keys and Endpoint** → copy Key 1 and the region into `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`.
3. If scoring says the locale is not supported for pronunciation assessment, set `AZURE_SPEECH_LANGUAGE=en-US`.

### OpenAI (speaking: transcription, grading, follow-ups; AI passage drafts)
platform.openai.com → create an API key, add a little credit, put it in `OPENAI_API_KEY`.

---

## 2. Run the backend and admin dashboard

Needs Node.js 20 or newer.

```bash
cd backend
npm install
npm run db:push             # creates the app tables in Neon (Neon Auth keeps its own tables in the neon_auth schema)
npm run db:seed             # streams, 10 levels, 10 speaking tasks, 3 starter passages (Computer Science L1-L3)
npm run dev                 # http://localhost:3000
```

Open http://localhost:3000/admin, enter your `ADMIN_EMAILS` address, and sign in with the code Neon emails you.

**Content to add before learners use it:**
- **Passages:** only Computer Science L1–L3 are written. Run `npm run content:draft` (needs OpenAI) to draft the other 57, or use **Admin → Content → ✨ Draft with AI**. Review each, then set it to **Published**.
- **Speaking media:** Levels 3–10 need an image or short video. Upload them in **Admin → Content → Speaking tasks → Edit**; they go to Neon Object Storage.
- **AI read-aloud audio** is generated automatically the first time a learner opens a passage, or with **Generate audio** on the passage page.

Re-running `npm run db:seed` never overwrites streams, levels or speaking tasks you edited in the dashboard.

Useful commands: `npm run typecheck`, `npm run build`, `npm run db:studio`.

---

## 3. Run the Android app

Needs Android Studio (Ladybug or newer) with JDK 17 and an emulator or a phone.

1. In Android Studio choose **File → Open** and pick the `android/` folder. Let Gradle sync finish (it downloads Gradle and the libraries the first time).
   - If Studio offers to add the Gradle wrapper or upgrade the Android Gradle Plugin, accept.
2. Copy `android/local.properties.example` to `android/local.properties` (Studio may already have created it with `sdk.dir`; just add the two lines) and set:
   - `API_BASE_URL=http://10.0.2.2:3000` — your computer's `localhost` as seen from the emulator. On a real phone use your computer's LAN IP (e.g. `http://192.168.1.20:3000`, same Wi-Fi) or your deployed https URL.
   - `GOOGLE_SERVER_CLIENT_ID=` your **Web** OAuth client ID (leave empty to test with email and guest only).
3. Press **Run**. Allow the microphone when asked.

This code was written without an Android SDK or Gradle available to me, so it has not been compiled yet. Expect a few small fixes on the first build (an import or a library version); the build output points to each one.

## 4. Deploying

- **Backend:** any Node host that allows requests of ~60 seconds (scoring a recording takes a few seconds): Vercel, Railway, Render, or a small VPS. Set the same environment variables there, with `APP_URL` set to the public https URL, and add that URL to Neon Auth trusted domains. Admin video uploads go through the backend, so on Vercel keep them under its request size limit or host elsewhere.
- **App:** set `API_BASE_URL` to your https backend in `local.properties`, then **Build → Generate Signed App Bundle** and upload the `.aab` to Google Play. Add the Play signing SHA-1 to the Android OAuth client.

---

## 5. How the main flows work

- **Sign-in:** Neon Managed Better Auth. The backend proxies `/api/auth/*` to Neon (email code: `email-otp/send-verification-otp` then `sign-in/email-otp`; Google: `sign-in/social` with an ID token). Neon sets the session as `__Secure-neon-auth.*` cookies; the Android app keeps them in encrypted storage and sends them with every request. The backend reads the session with `getSession()` and keeps a `learners` row per person for app data and reports. There is no guest mode (Managed Better Auth doesn't offer the anonymous plugin).
- **Files:** Neon Object Storage. The database stores object keys; responses contain signed links (24 h) or plain URLs for a public bucket.
- **Reading:** the app records one paragraph at a time (16 kHz WAV, up to 55 s) → `/api/v1/reading/attempts/:id/paragraphs/:index` → Azure scores each word against the passage → small connector words are skipped → after the last paragraph, `/complete` computes the accuracy, checks the level goal (60% at L1, +4 per level) and opens the next level.
- **Speaking:** the app records an answer (up to 90 s) → OpenAI transcribes it (English, Hindi or Hinglish) → OpenAI grades it against the level's rubric and returns accuracy, English share, tips and follow-up questions → gate rules decide if the level is passed.
- **Admin settings (no code changes needed):** Streams (add, rename, colour, icon, order, hide), Levels (names, pass goals, passage targets) and App settings (free levels, unlock-all for testing, prices shown in the app, default daily goal, keep recordings). The app loads streams and prices from the server.
- **Admin:** overview KPIs, level funnel, streams, learners (with access grants), pronunciation insights, speaking stats, content editor with AI drafts and uploads to Neon Object Storage, CSV reports, admin users (admin / editor / viewer) and an audit log.

## 6. Running costs to watch

Neon (database, auth, storage) has a free allowance that covers early testing; check Neon pricing for Auth MAU and storage limits. The services that bill per use are **Azure Speech** (per hour of audio scored and per character of speech generated) and **OpenAI** (per minute transcribed and per token graded). Check both pricing pages and set spending alerts before launch.

### Pronunciation scoring provider (Azure or SpeechSuper)
Reading scores can come from **Azure** (default) or **SpeechSuper**. Pick one in Admin → Settings → App settings → *Reading pronunciation scoring*; it applies to new recordings and each paragraph result records which provider scored it (`scoredBy`).
- SpeechSuper keys: speechsuper.com → Contact us. Add `SPEECHSUPER_APP_KEY` and `SPEECHSUPER_SECRET_KEY` to `backend/.env` and restart. The admin page refuses to switch to a provider whose keys are missing.
- Passage read-aloud audio and its word timings still use Azure.
- Adding another provider later: write an adapter in `src/lib/services/` that returns `AssessmentResult`, then add it to `PROVIDERS` in `src/lib/services/pronunciation.ts`.
