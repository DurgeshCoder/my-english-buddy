// Central place to read environment variables. Values are read lazily so the
// app can build without secrets; a missing value fails only where it is used.
import { ConfigError } from "@/lib/errors";

function read(name: string, fallback?: string): string {
  const v = process.env[name];
  if (v === undefined || v === "") {
    if (fallback !== undefined) return fallback;
    throw new ConfigError(name);
  }
  return v;
}

export const env = {
  // ---- Neon Postgres ----
  get databaseUrl() { return process.env.DATABASE_URL_POOLED || read("DATABASE_URL"); },

  // ---- Neon Managed Better Auth ----
  get neonAuthBaseUrl() { return read("NEON_AUTH_BASE_URL"); },
  /** Signs the cached session cookie. At least 32 characters. */
  get neonAuthCookieSecret() {
    return process.env.NEON_AUTH_COOKIE_SECRET
      || (process.env.NODE_ENV === "production" ? read("NEON_AUTH_COOKIE_SECRET") : "dev-only-cookie-secret-change-me-0123456789");
  },
  /** Public URL of this backend; sent to Neon Auth as the request origin (must be a trusted domain). */
  get appUrl() { return read("APP_URL", "http://localhost:3000").replace(/\/$/, ""); },
  get adminEmails() { return read("ADMIN_EMAILS", "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean); },

  // ---- Neon Object Storage (S3-compatible) ----
  get s3Endpoint() { return read("AWS_ENDPOINT_URL_S3"); },
  get s3Region() { return read("AWS_REGION", "ap-southeast-1"); },
  get s3AccessKeyId() { return read("AWS_ACCESS_KEY_ID"); },
  get s3SecretAccessKey() { return read("AWS_SECRET_ACCESS_KEY"); },
  get s3Bucket() { return read("S3_BUCKET"); },
  /** true if the bucket is public_read: files are served by plain URL instead of signed links. */
  get storagePublic() { return process.env.STORAGE_PUBLIC === "true"; },

  // ---- Azure AI Speech ----
  get azureKey() { return read("AZURE_SPEECH_KEY"); },
  get azureRegion() { return read("AZURE_SPEECH_REGION", "centralindia"); },
  get azureLanguage() { return read("AZURE_SPEECH_LANGUAGE", "en-IN"); },
  get azureVoice() { return read("AZURE_TTS_VOICE", "en-IN-NeerjaNeural"); },
  get hasAzure() { return Boolean(process.env.AZURE_SPEECH_KEY); },
  get hasOpenAI() { return Boolean(process.env.OPENAI_API_KEY); },

  // ---- SpeechSuper (pronunciation scoring, optional) ----
  get speechsuperAppKey() { return read("SPEECHSUPER_APP_KEY"); },
  get speechsuperSecretKey() { return read("SPEECHSUPER_SECRET_KEY"); },
  get hasSpeechSuper() { return Boolean(process.env.SPEECHSUPER_APP_KEY && process.env.SPEECHSUPER_SECRET_KEY); },

  // ---- OpenAI ----
  get openaiKey() { return read("OPENAI_API_KEY"); },
  get openaiModel() { return read("OPENAI_MODEL", "gpt-4o-mini"); },
  get openaiTranscribeModel() { return read("OPENAI_TRANSCRIBE_MODEL", "gpt-transcribe"); },

  // Free levels, unlock-all, prices and recordings are admin settings now (lib/domain/settings.ts);
  // FREE_LEVELS / UNLOCK_ALL_LEVELS / STORE_RECORDINGS in .env are only the starting defaults.
};
