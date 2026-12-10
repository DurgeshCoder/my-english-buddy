import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { route, requireUser } from "@/lib/api";
import { levelStates } from "@/lib/domain/access";
import { ensureProfile } from "@/lib/domain/progress";

/** Progress tab: tiles, accuracy by level, recurring red words, recent attempts, speaking trend. */
export const GET = route(async (req) => {
  const user = await requireUser(req);
  const profile = await ensureProfile(user.id);
  const [levels, reading, speaking, mean, mastered, redWords, recent, speakingRecent] = await Promise.all([
    db.select().from(schema.levels).orderBy(schema.levels.level),
    levelStates(user.id, "reading"),
    levelStates(user.id, "speaking"),
    db.select({ v: sql<number | null>`avg(${schema.readingAttempts.accuracy})` }).from(schema.readingAttempts)
      .where(and(eq(schema.readingAttempts.userId, user.id), eq(schema.readingAttempts.status, "completed"))),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.wordStats)
      .where(and(eq(schema.wordStats.userId, user.id), gt(schema.wordStats.correctCount, 0), sql`${schema.wordStats.correctCount} >= ${schema.wordStats.missCount}`)),
    db.select().from(schema.wordStats)
      .where(and(eq(schema.wordStats.userId, user.id), gt(schema.wordStats.missCount, 1), sql`${schema.wordStats.missCount} > ${schema.wordStats.correctCount}`))
      .orderBy(desc(schema.wordStats.missCount)).limit(12),
    db.select({
      id: schema.readingAttempts.id, level: schema.readingAttempts.level, title: schema.passages.title,
      words: schema.passages.wordCount, redWords: schema.readingAttempts.redWords, accuracy: schema.readingAttempts.accuracy,
      passed: schema.readingAttempts.passed, completedAt: schema.readingAttempts.completedAt,
    }).from(schema.readingAttempts).innerJoin(schema.passages, eq(schema.passages.id, schema.readingAttempts.passageId))
      .where(and(eq(schema.readingAttempts.userId, user.id), eq(schema.readingAttempts.status, "completed")))
      .orderBy(desc(schema.readingAttempts.completedAt)).limit(10),
    db.select({ level: schema.speakingAttempts.level, accuracy: schema.speakingAttempts.answerAccuracy, englishRatio: schema.speakingAttempts.englishRatio, createdAt: schema.speakingAttempts.createdAt })
      .from(schema.speakingAttempts).where(eq(schema.speakingAttempts.userId, user.id))
      .orderBy(desc(schema.speakingAttempts.createdAt)).limit(20),
  ]);
  const current = reading.current;
  return Response.json({
    profile: { xp: profile.xp, streak: profile.streakCount, streamId: profile.streamId },
    tiles: {
      currentLevel: current,
      currentThreshold: levels[current - 1]?.readingThreshold ?? 96,
      meanAccuracy: mean[0].v === null ? null : Math.round(Number(mean[0].v) * 10) / 10,
      levelsPassed: reading.states.filter((s) => s.state === "passed").length,
      wordsMastered: mastered[0].n,
    },
    readingByLevel: levels.map((l) => {
      const s = reading.states[l.level - 1];
      return { level: l.level, threshold: l.readingThreshold, bestScore: s.bestScore, state: s.state, lastActivityAt: s.lastActivityAt };
    }),
    speakingByLevel: speaking.states.map((s) => ({ level: s.level, bestScore: s.bestScore, bestEnglishRatio: s.bestEnglishRatio, state: s.state })),
    speakingCurrentLevel: speaking.current,
    recurringRedWords: redWords.map((w) => ({ word: w.word, count: w.missCount })),
    recentAttempts: recent.map((r) => ({ ...r, redWordCount: r.redWords.length, redWords: undefined })),
    speakingTrend: speakingRecent.reverse(),
  });
});
