import "server-only";

/** Which outside services have their keys in backend/.env. Values are never read out. */
export type SetupItem = { name: string; purpose: string; keys: string[]; missing: string[]; required: boolean };

const has = (k: string) => Boolean(process.env[k]?.trim());

export function setupStatus(): SetupItem[] {
  const items: Omit<SetupItem, "missing">[] = [
    { name: "Neon database", purpose: "Everything", keys: ["DATABASE_URL"], required: true },
    { name: "Neon Auth", purpose: "Sign-in for learners and admins", keys: ["NEON_AUTH_BASE_URL"], required: true },
    { name: "Neon Object Storage", purpose: "Passage audio, word audio, uploads, recordings", keys: ["AWS_ENDPOINT_URL_S3", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "S3_BUCKET"], required: true },
    { name: "Azure Speech", purpose: "Reading scores, passage audio, word audio", keys: ["AZURE_SPEECH_KEY", "AZURE_SPEECH_REGION"], required: true },
    { name: "OpenAI", purpose: "Speaking studio and AI passage drafts", keys: ["OPENAI_API_KEY"], required: true },
    { name: "SpeechSuper", purpose: "Optional second scoring provider", keys: ["SPEECHSUPER_APP_KEY", "SPEECHSUPER_SECRET_KEY"], required: false },
  ];
  return items.map((i) => ({ ...i, missing: i.keys.filter((k) => !has(k)) }));
}
