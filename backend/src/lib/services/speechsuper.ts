import { createHash, randomUUID } from "node:crypto";
import { env } from "@/env";
import type { AssessmentResult, AzureWord } from "./azure-speech";

/**
 * SpeechSuper scripted paragraph assessment (coreType "para.eval") over HTTP.
 * Request: multipart form with "text" (connect + start params as JSON) and "audio".
 * Result words come back in result.sentences[].details[] and are mapped onto the
 * same shape as Azure's so scoreParagraph() works unchanged.
 */
const HOST = "https://api.speechsuper.com";
const CORE = "para.eval";

const sha1 = (s: string) => createHash("sha1").update(s).digest("hex");

type SsWord = {
  word?: string; char?: string;
  overall?: number; pronunciation?: number;
  scores?: { overall?: number; pronunciation?: number };
  readType?: number | string; // 0 normal, 1/2 insertion, 3 omission, 4 repeat, 6 substitution
  start?: number; end?: number;
  span?: { start?: number; end?: number }; // 10 ms units
};
type SsResponse = {
  error?: string; errId?: number | string; errorId?: number | string; eof?: number;
  result?: {
    overall?: number; pronunciation?: number; fluency?: number; integrity?: number;
    words?: SsWord[];
    sentences?: { sentence?: string; details?: SsWord[]; words?: SsWord[] }[];
    warning?: unknown[];
  };
};

const ERROR_TYPE: Record<number, string> = { 0: "None", 1: "Insertion", 2: "Insertion", 3: "Omission", 4: "Insertion", 6: "Mispronunciation" };

export async function assessWithSpeechSuper(audio: ArrayBuffer, referenceText: string, userId: string): Promise<AssessmentResult> {
  const appKey = env.speechsuperAppKey;
  const secret = env.speechsuperSecretKey;
  const ts = Date.now().toString();
  const uid = userId.slice(0, 64);
  const params = {
    connect: {
      cmd: "connect",
      param: {
        sdk: { version: 16777472, source: 9, protocol: 2 },
        app: { applicationId: appKey, sig: sha1(appKey + ts + secret), timestamp: ts },
      },
    },
    start: {
      cmd: "start",
      param: {
        app: { applicationId: appKey, sig: sha1(appKey + ts + uid + secret), userId: uid, timestamp: ts },
        audio: { audioType: "wav", sampleRate: 16000, channel: 1, sampleBytes: 2 },
        request: {
          coreType: CORE,
          refText: referenceText,
          paragraph_need_word_score: 1,
          tokenId: randomUUID().replace(/-/g, "").toUpperCase(),
        },
      },
    },
  };

  const form = new FormData();
  form.append("text", JSON.stringify(params));
  form.append("audio", new Blob([audio], { type: "audio/wav" }), "audio.wav");
  const res = await fetch(`${HOST}/${CORE}`, { method: "POST", headers: { "Request-Index": "0" }, body: form });
  if (!res.ok) throw new Error(`SpeechSuper failed ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = (await res.json()) as SsResponse;
  if (json.error || json.errId || json.errorId) {
    throw new Error(`SpeechSuper error ${json.errId ?? json.errorId ?? ""}: ${json.error ?? "unknown"}`);
  }
  const r = json.result;
  if (!r) return { recognized: "", words: [], accuracy: null, fluency: null, completeness: 0 };

  const raw: SsWord[] = Array.isArray(r.words) ? r.words : (r.sentences ?? []).flatMap((s) => s.details ?? s.words ?? []);
  const words: AzureWord[] = raw.map((w) => {
    const score = w.scores?.pronunciation ?? w.scores?.overall ?? w.pronunciation ?? w.overall ?? null;
    const errorType = ERROR_TYPE[Number(w.readType ?? 0)] ?? "None";
    const start = w.span?.start ?? w.start ?? 0;
    const end = w.span?.end ?? w.end ?? start;
    return {
      word: (w.word ?? w.char ?? "").trim(),
      accuracy: errorType === "Omission" ? 0 : score,
      errorType,
      offsetMs: Math.round(start * 10),
      durationMs: Math.max(0, Math.round((end - start) * 10)),
    };
  }).filter((w) => w.word);

  const spoken = words.filter((w) => w.errorType !== "Omission");
  return {
    recognized: spoken.map((w) => w.word).join(" "),
    words: spoken.length ? words : [], // nothing heard → caller asks to read again
    accuracy: r.pronunciation ?? r.overall ?? null,
    fluency: r.fluency ?? null,
    completeness: r.integrity ?? null,
  };
}
