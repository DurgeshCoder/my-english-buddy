import { env } from "@/env";
import { getSettings, type ScoringProviderId } from "@/lib/domain/settings";
import { assessPronunciation as azureAssess, type AssessmentResult } from "./azure-speech";
import { assessWithSpeechSuper } from "./speechsuper";

/**
 * Reading pronunciation scoring, routed to the provider chosen in
 * Admin → Settings → App settings. To add a provider: write an adapter that
 * returns AssessmentResult, add it to PROVIDERS, and add its id to ScoringProviderId.
 */
type Provider = {
  id: ScoringProviderId;
  name: string;
  description: string;
  configured: () => boolean;
  envKeys: string[];
  assess: (wav16k: ArrayBuffer, referenceText: string, userId: string) => Promise<AssessmentResult>;
};

export const PROVIDERS: Provider[] = [
  {
    id: "azure",
    name: "Azure AI Speech",
    description: "Microsoft pronunciation assessment. About $1.32 per audio hour; 5 hours free each month.",
    configured: () => env.hasAzure,
    envKeys: ["AZURE_SPEECH_KEY", "AZURE_SPEECH_REGION"],
    assess: (wav, text) => azureAssess(wav, "audio/wav; codecs=audio/pcm; samplerate=16000", text),
  },
  {
    id: "speechsuper",
    name: "SpeechSuper",
    description: "Pronunciation assessment API, paragraph mode. About $0.004 per paragraph; $20 monthly minimum.",
    configured: () => env.hasSpeechSuper,
    envKeys: ["SPEECHSUPER_APP_KEY", "SPEECHSUPER_SECRET_KEY"],
    assess: (wav, text, userId) => assessWithSpeechSuper(wav, text, userId),
  },
];

export function providerStatus() {
  return PROVIDERS.map(({ id, name, description, envKeys, configured }) => ({ id, name, description, envKeys, configured: configured() }));
}

/** Scores one paragraph recording (WAV, 16 kHz mono PCM) with the active provider. */
export async function scoreRecording(wav16k: ArrayBuffer, referenceText: string, userId: string) {
  const { scoringProvider } = await getSettings();
  const provider = PROVIDERS.find((p) => p.id === scoringProvider) ?? PROVIDERS[0];
  if (!provider.configured()) {
    throw new Error(`${provider.name} is selected for scoring but its keys are missing (${provider.envKeys.join(", ")}).`);
  }
  const result = await provider.assess(wav16k, referenceText, userId);
  return { result, provider: provider.id };
}
