/**
 * Seeds streams, the level ladder, the 10 speaking tasks and starter passages.
 * Safe to run more than once: existing rows are updated, passages are added only if missing.
 *   npm run db:seed
 */
import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { db, schema } from "../src/db";
import { STREAMS, LEVELS } from "../src/lib/domain/levels";
import { SPEAKING_TASKS, STARTER_PASSAGES } from "../src/lib/domain/seed-data";
import { countWords } from "../src/lib/domain/text";

async function main() {
  for (const s of STREAMS) {
    // Existing rows are left alone so admin edits survive a re-seed.
    await db.insert(schema.streams).values(s).onConflictDoNothing();
  }
  for (const l of LEVELS) {
    await db.insert(schema.levels).values(l).onConflictDoNothing();
  }
  for (const t of SPEAKING_TASKS) {
    const row = { mediaCaption: null, mediaUrl: null, ...t };
    await db.insert(schema.speakingTasks).values(row).onConflictDoNothing();
  }
  for (const p of STARTER_PASSAGES) {
    const existing = await db.select().from(schema.passages)
      .where(and(eq(schema.passages.streamId, p.streamId), eq(schema.passages.level, p.level)));
    if (existing.length) continue;
    const { words, main } = countWords(p.paragraphs);
    await db.insert(schema.passages).values({ ...p, wordCount: words, mainWordCount: main, status: "published" });
  }
  // Dashboard admins from ADMIN_EMAILS (also added automatically on their first /admin sign-in).
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  for (const email of admins) {
    await db.insert(schema.staff).values({ email, role: "admin", addedBy: "ADMIN_EMAILS" })
      .onConflictDoUpdate({ target: schema.staff.email, set: { role: "admin" } });
  }
  console.log(`Seed complete: streams, levels, speaking tasks, starter passages, ${admins.length} admin(s).`);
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
