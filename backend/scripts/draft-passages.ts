/**
 * Drafts a passage with AI for every stream x level that has none yet.
 * Drafts are saved with status "draft": review and publish them in /admin/content.
 *   npm run content:draft            (all missing)
 *   npm run content:draft -- cs      (one stream)
 */
import "dotenv/config";
import { db, schema } from "../src/db";
import { asc } from "drizzle-orm";
import { draftPassage } from "../src/lib/services/openai";
import { countWords } from "../src/lib/domain/text";

async function main() {
  const only = process.argv[2];
  const STREAMS = (await db.select().from(schema.streams).orderBy(asc(schema.streams.sortOrder))).filter((s) => s.active);
  const LEVELS = await db.select().from(schema.levels).orderBy(asc(schema.levels.level));
  const existing = await db.select({ s: schema.passages.streamId, l: schema.passages.level }).from(schema.passages);
  const have = new Set(existing.map((e) => `${e.s}:${e.l}`));
  for (const s of STREAMS.filter((x) => !only || x.id === only)) {
    for (const l of LEVELS) {
      if (have.has(`${s.id}:${l.level}`)) continue;
      process.stdout.write(`Drafting ${s.name} L${l.level}... `);
      const d = await draftPassage({
        stream: s.name, level: l.level, levelName: l.readingName, profile: l.readingProfile,
        paragraphs: l.targetParagraphs, words: l.targetWords, wordsPerSentence: l.targetWordsPerSentence,
      });
      const { words, main } = countWords(d.paragraphs);
      await db.insert(schema.passages).values({ streamId: s.id, level: l.level, title: d.title, paragraphs: d.paragraphs, wordCount: words, mainWordCount: main, status: "draft" });
      console.log(`"${d.title}" (${words} words)`);
    }
  }
}

main().then(() => process.exit(0)).catch((e) => {
  // Drizzle wraps the database error; print the real reason first.
  const cause = (e as { cause?: { message?: string; code?: string; hint?: string } }).cause;
  console.error("\nFAILED:", cause?.message ?? (e as Error).message);
  if (cause?.code) console.error("code:", cause.code);
  if (cause?.hint) console.error("hint:", cause.hint);
  if (/does not exist/i.test(cause?.message ?? "")) console.error("→ Tables are missing. Run `npm run db:push` first, then `npm run db:seed` again.");
  process.exit(1);
});
