import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { route, requireUser, HttpError } from "@/lib/api";
import { levelStates } from "@/lib/domain/access";
import { logEvent, recordPractice, upsertLevelProgress } from "@/lib/domain/progress";
import { redWordsOf, updateWordStats } from "@/lib/domain/reading";

/** Finishes a reading attempt: overall score, pass check, auto level-up, XP and streak. */
export const POST = route(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser(req);
  const { id } = await ctx.params;
  const [attempt] = await db.select().from(schema.readingAttempts)
    .where(and(eq(schema.readingAttempts.id, id), eq(schema.readingAttempts.userId, user.id)));
  if (!attempt) throw new HttpError(404, "Attempt not found", "not_found");
  if (attempt.status === "completed") throw new HttpError(409, "Attempt already completed", "completed");
  const [passage] = await db.select().from(schema.passages).where(eq(schema.passages.id, attempt.passageId));
  if (attempt.paragraphResults.length < passage.paragraphs.length) {
    throw new HttpError(400, "Read every paragraph before finishing", "incomplete");
  }
  const [lvl] = await db.select().from(schema.levels).where(eq(schema.levels.level, attempt.level));
  const before = await levelStates(user.id, "reading");
  const wasPassed = before.states[attempt.level - 1].state === "passed";

  const mainTotal = attempt.paragraphResults.reduce((a, r) => a + r.mainTotal, 0);
  const mainCorrect = attempt.paragraphResults.reduce((a, r) => a + r.mainCorrect, 0);
  const accuracy = mainTotal ? Math.round((mainCorrect / mainTotal) * 1000) / 10 : 0;
  const passed = accuracy >= lvl.readingThreshold;
  const redWords = redWordsOf(attempt.paragraphResults);

  await db.update(schema.readingAttempts)
    .set({ status: "completed", mainTotal, mainCorrect, accuracy, redWords, passed, completedAt: new Date() })
    .where(eq(schema.readingAttempts.id, id));
  await updateWordStats(user.id, attempt.paragraphResults);
  await upsertLevelProgress({ userId: user.id, track: "reading", level: attempt.level, score: accuracy, passed });

  const newlyPassed = passed && !wasPassed;
  const xp = 10 + Math.round(mainCorrect / 5) + (newlyPassed ? 50 : 0);
  const practice = await recordPractice(user.id, xp);
  await logEvent(user.id, "reading_attempt_completed", { level: attempt.level, accuracy, passed, streamId: attempt.streamId });
  if (newlyPassed) await logEvent(user.id, "level_passed", { track: "reading", level: attempt.level, accuracy });

  const after = await levelStates(user.id, "reading");
  const next = attempt.level < 10 ? after.states[attempt.level] : null;
  return Response.json({
    accuracy,
    threshold: lvl.readingThreshold,
    passed,
    newlyPassed,
    mainTotal,
    mainCorrect,
    redWords,
    xpEarned: xp,
    streak: practice.streak,
    nextLevel: next ? { level: next.level, state: next.state } : null,
  });
});
