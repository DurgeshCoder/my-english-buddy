import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { ParagraphAudio } from "@/db/app-schema";
import { assessPronunciation, synthesize } from "@/lib/services/azure-speech";
import { putObject, fileUrl } from "@/lib/services/storage";
import { normalize } from "./text";

/**
 * Creates the AI read-aloud audio for a passage, one MP3 per paragraph, plus word
 * timings for karaoke highlighting. Timings come from running the synthesized speech
 * back through Azure recognition against the same text.
 */
export async function generatePassageAudio(passageId: string) {
  const [p] = await db.select().from(schema.passages).where(eq(schema.passages.id, passageId));
  if (!p) throw new Error("Passage not found");
  const audio: ParagraphAudio[] = [];
  for (let i = 0; i < p.paragraphs.length; i++) {
    const text = p.paragraphs[i];
    const [mp3, wav] = await Promise.all([synthesize(text, "mp3"), synthesize(text, "wav")]);
    const [key, assessed] = await Promise.all([
      putObject("tts/passages", `${p.streamId}-l${p.level}-p${i + 1}.mp3`, Buffer.from(mp3), "audio/mpeg"),
      assessPronunciation(wav, "audio/wav; codecs=audio/pcm; samplerate=16000", text),
    ]);
    audio.push({
      url: key, // object key; turned into a URL when sent (see withAudioUrls)
      timings: assessed.words
        .filter((w) => w.errorType !== "Insertion")
        .map((w) => ({ word: w.word, offsetMs: w.offsetMs, durationMs: w.durationMs })),
    });
  }
  await db.update(schema.passages).set({ audio, updatedAt: new Date() }).where(eq(schema.passages.id, passageId));
  return audio;
}

/** Turns stored audio keys into URLs the app can play. */
export async function withAudioUrls(audio: ParagraphAudio[] | null) {
  if (!audio) return null;
  return Promise.all(audio.map(async (a) => ({ ...a, url: (await fileUrl(a.url)) ?? "" })));
}

/** AI pronunciation of one word, cached in object storage. */
export async function wordAudioUrl(rawWord: string) {
  const word = normalize(rawWord).slice(0, 60);
  if (!word) throw new Error("Empty word");
  const [cached] = await db.select().from(schema.wordAudio).where(eq(schema.wordAudio.word, word));
  if (cached) return (await fileUrl(cached.url))!;
  const mp3 = await synthesize(word, "mp3", "-10%");
  const key = await putObject("tts/words", `${word.replace(/[^a-z0-9]/g, "_")}.mp3`, Buffer.from(mp3), "audio/mpeg");
  await db.insert(schema.wordAudio).values({ word, url: key }).onConflictDoNothing();
  return (await fileUrl(key))!;
}
