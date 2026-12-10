import { eq } from "drizzle-orm";
import { getLevels, getSettings, getStreams } from "./settings";
import { db, schema } from "@/db";
import { tokens } from "./text";

/** Active streams, the level ladder and pricing, for the app. */
export async function catalog() {
  const [streams, levels, settings] = await Promise.all([getStreams({ activeOnly: true }), getLevels(), getSettings()]);
  return {
    streams: streams.map(({ id, name, description, accentColor, icon, sortOrder }) => ({ id, name, description, accentColor, icon, sortOrder })),
    levels,
    pricing: { freeLevels: settings.freeLevels, levelPriceInr: settings.levelPriceInr, monthlyPriceInr: settings.monthlyPriceInr },
  };
}

/** First sentence of a passage, shown on level cards. */
export function sampleSentence(paragraphs: string[]) {
  const first = paragraphs[0] ?? "";
  const m = first.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : first).trim();
}

export async function publishedPassages(streamId: string) {
  const rows = await db.select().from(schema.passages).where(eq(schema.passages.streamId, streamId));
  const byLevel = new Map<number, (typeof rows)[number]>();
  // Newest published passage per level.
  for (const r of rows.filter((r) => r.status === "published").sort((a, b) => +a.updatedAt - +b.updatedAt)) byLevel.set(r.level, r);
  return byLevel;
}

export function passageStats(paragraphs: string[], wordCount: number) {
  const sentences = paragraphs.join(" ").split(/[.!?]+\s/).filter((s) => tokens(s).length > 0).length || 1;
  return { paragraphs: paragraphs.length, words: wordCount, wordsPerSentence: Math.round(wordCount / sentences) };
}
