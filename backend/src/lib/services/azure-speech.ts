import { env } from "@/env";

/**
 * Azure AI Speech via REST.
 * - Pronunciation assessment: speech-to-text REST API for short audio (max ~60 s per request),
 *   so the app records one paragraph at a time.
 * - Text-to-speech: neural voice (default en-IN-NeerjaNeural).
 */

export type AzureWord = {
  word: string;
  accuracy: number | null;
  errorType: string; // None | Mispronunciation | Omission | Insertion | ...
  offsetMs: number;
  durationMs: number;
};

export type AssessmentResult = {
  recognized: string;
  words: AzureWord[];
  accuracy: number | null;
  fluency: number | null;
  completeness: number | null;
};

type RawWord = {
  Word: string; Offset?: number; Duration?: number;
  AccuracyScore?: number; ErrorType?: string;
  PronunciationAssessment?: { AccuracyScore?: number; ErrorType?: string };
};

export async function assessPronunciation(audio: ArrayBuffer, contentType: string, referenceText: string): Promise<AssessmentResult> {
  const config = {
    ReferenceText: referenceText,
    GradingSystem: "HundredMark",
    Granularity: "Word",
    Dimension: "Comprehensive",
    EnableMiscue: true,
  };
  const url = `https://${env.azureRegion}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${encodeURIComponent(env.azureLanguage)}&format=detailed`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": env.azureKey,
      "Content-Type": contentType,
      Accept: "application/json",
      "Pronunciation-Assessment": Buffer.from(JSON.stringify(config)).toString("base64"),
    },
    body: audio,
  });
  if (!res.ok) throw new Error(`Azure assessment failed ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as {
    RecognitionStatus: string;
    NBest?: Array<{
      Display?: string;
      AccuracyScore?: number; FluencyScore?: number; CompletenessScore?: number;
      PronunciationAssessment?: { AccuracyScore?: number; FluencyScore?: number; CompletenessScore?: number };
      Words?: RawWord[];
    }>;
  };
  if (json.RecognitionStatus !== "Success" || !json.NBest?.length) {
    return { recognized: "", words: [], accuracy: null, fluency: null, completeness: 0 };
  }
  const best = json.NBest[0];
  const pa = best.PronunciationAssessment ?? best;
  return {
    recognized: best.Display ?? "",
    accuracy: pa.AccuracyScore ?? null,
    fluency: pa.FluencyScore ?? null,
    completeness: pa.CompletenessScore ?? null,
    words: (best.Words ?? []).map((w) => ({
      word: w.Word,
      accuracy: w.PronunciationAssessment?.AccuracyScore ?? w.AccuracyScore ?? null,
      errorType: w.PronunciationAssessment?.ErrorType ?? w.ErrorType ?? "None",
      offsetMs: Math.round((w.Offset ?? 0) / 10_000), // ticks of 100 ns
      durationMs: Math.round((w.Duration ?? 0) / 10_000),
    })),
  };
}

function escapeXml(s: string) {
  return s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
}

/** Returns audio bytes. format: "mp3" for playback, "wav" (16 kHz PCM) for timing analysis. */
export async function synthesize(text: string, format: "mp3" | "wav", rate = "0%"): Promise<ArrayBuffer> {
  const ssml = `<speak version="1.0" xml:lang="en-IN"><voice name="${env.azureVoice}"><prosody rate="${rate}">${escapeXml(text)}</prosody></voice></speak>`;
  const res = await fetch(`https://${env.azureRegion}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": env.azureKey,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": format === "mp3" ? "audio-24khz-48kbitrate-mono-mp3" : "riff-16khz-16bit-mono-pcm",
      "User-Agent": "my-english-buddy",
    },
    body: ssml,
  });
  if (!res.ok) throw new Error(`Azure TTS failed ${res.status}: ${await res.text()}`);
  return res.arrayBuffer();
}
