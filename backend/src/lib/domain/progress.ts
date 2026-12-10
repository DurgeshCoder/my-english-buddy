import { sql, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings } from "./settings";

/** Today's date in India, YYYY-MM-DD. */
export function todayIST(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
}

export async function ensureProfile(userId: string) {
  const [existing] = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, userId));
  if (existing) return existing;
  await db.insert(schema.profiles).values({ userId, dailyGoal: (await getSettings()).defaultDailyGoal }).onConflictDoNothing();
  const [p] = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, userId));
  return p;
}

/** Adds XP and updates the daily streak. Returns the new streak and whether it grew today. */
export async function recordPractice(userId: string, xp: number) {
  const p = await ensureProfile(userId);
  const today = todayIST();
  const yesterday = todayIST(new Date(Date.now() - 86_400_000));
  let streak = p.streakCount;
  if (p.lastPracticeDate !== today) streak = p.lastPracticeDate === yesterday ? streak + 1 : 1;
  await db.update(schema.profiles)
    .set({ xp: p.xp + xp, streakCount: streak, lastPracticeDate: today, updatedAt: new Date() })
    .where(eq(schema.profiles.userId, userId));
  return { streak, xpTotal: p.xp + xp, streakGrew: p.lastPracticeDate !== today };
}

export async function upsertLevelProgress(input: {
  userId: string; track: "reading" | "speaking"; level: number; score: number;
  englishRatio?: number | null; passed: boolean; goodResponse?: boolean;
}) {
  const now = new Date();
  await db.execute(sql`
    INSERT INTO level_progress (user_id, track, level, best_score, best_english_ratio, attempts, good_responses, status, last_activity_at, passed_at)
    VALUES (${input.userId}, ${input.track}, ${input.level}, ${input.score}, ${input.englishRatio ?? null}, 1,
            ${input.goodResponse ? 1 : 0}, ${input.passed ? "passed" : "in_progress"}, ${now}, ${input.passed ? now : null})
    ON CONFLICT (user_id, track, level) DO UPDATE SET
      best_score = GREATEST(level_progress.best_score, EXCLUDED.best_score),
      best_english_ratio = GREATEST(level_progress.best_english_ratio, EXCLUDED.best_english_ratio),
      attempts = level_progress.attempts + 1,
      good_responses = level_progress.good_responses + EXCLUDED.good_responses,
      status = CASE WHEN level_progress.status = 'passed' OR EXCLUDED.status = 'passed' THEN 'passed' ELSE 'in_progress' END,
      last_activity_at = EXCLUDED.last_activity_at,
      passed_at = COALESCE(level_progress.passed_at, EXCLUDED.passed_at)`);
  const [row] = await db.execute(sql`SELECT * FROM level_progress WHERE user_id = ${input.userId} AND track = ${input.track} AND level = ${input.level}`).then((r) => r.rows as Record<string, unknown>[]);
  return row;
}

export async function logEvent(userId: string | null, name: string, props: Record<string, unknown> = {}) {
  try {
    await db.insert(schema.events).values({ userId, name, props });
  } catch (e) {
    console.error("event log failed", e);
  }
}
