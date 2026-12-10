import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

type Row = Record<string, unknown>;
async function rows<T = Row>(q: ReturnType<typeof sql>): Promise<T[]> {
  const r = await db.execute(q);
  return r.rows as T[];
}
const n = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));

/** Learners = everyone in the learners table except dashboard staff. */
const LEARNER = sql`NOT EXISTS (SELECT 1 FROM staff s WHERE s.email = u.email)`;

export async function overview() {
  const [k] = await rows(sql`
    SELECT
      (SELECT count(*) FROM learners u WHERE ${LEARNER}) AS learners,
      (SELECT count(*) FROM learners u WHERE ${LEARNER} AND u.created_at > now() - interval '7 days') AS new7,
      (SELECT count(DISTINCT user_id) FROM events WHERE created_at > date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata') AS dau,
      (SELECT count(DISTINCT user_id) FROM events WHERE created_at > now() - interval '30 days') AS mau,
      (SELECT count(*) FROM reading_attempts WHERE status='completed' AND completed_at > now() - interval '7 days') AS reading7,
      (SELECT avg(accuracy) FROM reading_attempts WHERE status='completed' AND completed_at > now() - interval '7 days') AS acc7,
      (SELECT count(*) FROM speaking_attempts WHERE created_at > now() - interval '7 days') AS speaking7,
      (SELECT count(*) FROM events WHERE name='level_passed' AND created_at > now() - interval '7 days') AS passes7,
      (SELECT count(DISTINCT user_id) FROM level_progress WHERE track='reading' AND level=3 AND status='passed') AS passedL3,
      (SELECT count(DISTINCT user_id) FROM entitlements WHERE revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now())) AS withAccess
  `);
  const [ret] = await rows(sql`
    WITH cohort AS (
      SELECT u.id, u.created_at FROM learners u
      WHERE ${LEARNER} AND u.created_at BETWEEN now() - interval '37 days' AND now() - interval '7 days'
    )
    SELECT count(*) AS cohort,
      count(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM events e WHERE e.user_id = cohort.id AND e.created_at >= cohort.created_at + interval '7 days'
      )) AS retained
    FROM cohort`);
  const daily = await rows<{ day: string; active: number; reading: number; speaking: number; signups: number }>(sql`
    WITH days AS (
      SELECT generate_series((now() AT TIME ZONE 'Asia/Kolkata')::date - 29, (now() AT TIME ZONE 'Asia/Kolkata')::date, '1 day')::date AS d
    )
    SELECT to_char(d, 'DD Mon') AS day,
      (SELECT count(DISTINCT user_id) FROM events WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date = d) AS active,
      (SELECT count(*) FROM reading_attempts WHERE status='completed' AND (completed_at AT TIME ZONE 'Asia/Kolkata')::date = d) AS reading,
      (SELECT count(*) FROM speaking_attempts WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date = d) AS speaking,
      (SELECT count(*) FROM learners u WHERE ${LEARNER} AND (u.created_at AT TIME ZONE 'Asia/Kolkata')::date = d) AS signups
    FROM days ORDER BY d`);
  return {
    learners: n(k.learners), new7: n(k.new7), dau: n(k.dau), mau: n(k.mau),
    reading7: n(k.reading7), acc7: k.acc7 === null ? null : n(k.acc7), speaking7: n(k.speaking7), passes7: n(k.passes7),
    passedL3: n(k.passedl3), withAccess: n(k.withaccess),
    retentionCohort: n(ret.cohort), retained: n(ret.retained),
    daily: daily.map((d) => ({ day: d.day, active: n(d.active), reading: n(d.reading), speaking: n(d.speaking), signups: n(d.signups) })),
  };
}

export async function funnel(track: "reading" | "speaking", streamId?: string) {
  const streamFilter = streamId ? sql`AND p.stream_id = ${streamId}` : sql``;
  const r = await rows<{ level: number; reached: number; passed: number; avg_best: number | null; avg_attempts: number | null }>(sql`
    SELECT lp.level,
      count(*) AS reached,
      count(*) FILTER (WHERE lp.status = 'passed') AS passed,
      avg(lp.best_score) AS avg_best,
      avg(lp.attempts) AS avg_attempts
    FROM level_progress lp LEFT JOIN profiles p ON p.user_id = lp.user_id
    WHERE lp.track = ${track} ${streamFilter}
    GROUP BY lp.level ORDER BY lp.level`);
  const byLevel = new Map(r.map((x) => [n(x.level), x]));
  return Array.from({ length: 10 }, (_, i) => {
    const x = byLevel.get(i + 1);
    return {
      level: i + 1,
      reached: n(x?.reached), passed: n(x?.passed),
      avgBest: x?.avg_best === null || x?.avg_best === undefined ? null : Math.round(n(x.avg_best) * 10) / 10,
      avgAttempts: x?.avg_attempts ? Math.round(n(x.avg_attempts) * 10) / 10 : null,
    };
  });
}

export async function streamsReport() {
  const r = await rows(sql`
    SELECT s.id, s.name, s.accent_color,
      (SELECT count(*) FROM profiles p JOIN learners u ON u.id = p.user_id WHERE p.stream_id = s.id AND ${LEARNER}) AS learners,
      (SELECT count(*) FROM reading_attempts a WHERE a.stream_id = s.id AND a.status='completed') AS attempts,
      (SELECT avg(a.accuracy) FROM reading_attempts a WHERE a.stream_id = s.id AND a.status='completed') AS avg_acc,
      (SELECT count(*) FROM reading_attempts a WHERE a.stream_id = s.id AND a.passed) AS passes,
      (SELECT count(*) FROM passages ps WHERE ps.stream_id = s.id AND ps.status='published') AS published,
      (SELECT count(*) FROM passages ps WHERE ps.stream_id = s.id AND ps.status='draft') AS drafts
    FROM streams s ORDER BY s.sort_order`);
  return r.map((x) => ({
    id: String(x.id), name: String(x.name), color: String(x.accent_color),
    learners: n(x.learners), attempts: n(x.attempts), avgAcc: x.avg_acc === null ? null : n(x.avg_acc),
    passes: n(x.passes), published: n(x.published), drafts: n(x.drafts),
  }));
}

export async function topRedWords(opts: { streamId?: string; level?: number; limit?: number }) {
  const f1 = opts.streamId ? sql`AND a.stream_id = ${opts.streamId}` : sql``;
  const f2 = opts.level ? sql`AND a.level = ${opts.level}` : sql``;
  const r = await rows<{ word: string; misses: number; learners: number }>(sql`
    SELECT w AS word, count(*) AS misses, count(DISTINCT a.user_id) AS learners
    FROM reading_attempts a, jsonb_array_elements_text(a.red_words) AS w
    WHERE a.status = 'completed' ${f1} ${f2}
    GROUP BY w ORDER BY misses DESC LIMIT ${opts.limit ?? 50}`);
  return r.map((x) => ({ word: x.word, misses: n(x.misses), learners: n(x.learners) }));
}

export async function speakingReport() {
  const r = await rows(sql`
    SELECT t.level, t.name, t.accuracy_target, t.english_target, t.language_mode,
      count(a.id) AS attempts,
      count(DISTINCT a.user_id) AS learners,
      avg(a.answer_accuracy) AS avg_acc,
      avg(a.english_ratio) AS avg_en,
      count(a.id) FILTER (WHERE a.answer_accuracy >= t.accuracy_target AND a.english_ratio >= t.english_target) AS good,
      (SELECT count(*) FROM level_progress lp WHERE lp.track='speaking' AND lp.level = t.level AND lp.status='passed') AS passed
    FROM speaking_tasks t LEFT JOIN speaking_attempts a ON a.level = t.level
    GROUP BY t.level ORDER BY t.level`);
  return r.map((x) => ({
    level: n(x.level), name: String(x.name), accuracyTarget: n(x.accuracy_target), englishTarget: n(x.english_target),
    languageMode: String(x.language_mode), attempts: n(x.attempts), learners: n(x.learners),
    avgAcc: x.avg_acc === null ? null : n(x.avg_acc), avgEn: x.avg_en === null ? null : n(x.avg_en),
    good: n(x.good), passed: n(x.passed),
  }));
}

export async function learnersList(q: string, page: number, size = 50) {
  const like = `%${q.trim().toLowerCase()}%`;
  const search = q.trim() ? sql`AND (lower(u.email) LIKE ${like} OR lower(u.name) LIKE ${like})` : sql``;
  const r = await rows(sql`
    SELECT u.id, u.name, u.email, u.created_at, p.stream_id, p.xp, p.streak_count,
      (SELECT max(level) FROM level_progress lp WHERE lp.user_id = u.id AND lp.track='reading' AND lp.status='passed') AS reading_passed,
      (SELECT max(level) FROM level_progress lp WHERE lp.user_id = u.id AND lp.track='speaking' AND lp.status='passed') AS speaking_passed,
      (SELECT max(created_at) FROM events e WHERE e.user_id = u.id) AS last_active,
      count(*) OVER () AS total
    FROM learners u LEFT JOIN profiles p ON p.user_id = u.id
    WHERE ${LEARNER} ${search}
    ORDER BY u.created_at DESC LIMIT ${size} OFFSET ${(page - 1) * size}`);
  return {
    total: r.length ? n(r[0].total) : 0,
    rows: r.map((x) => ({
      id: String(x.id), name: String(x.name ?? ""), email: String(x.email), createdAt: x.created_at as string,
      streamId: (x.stream_id as string) ?? null, xp: n(x.xp), streak: n(x.streak_count),
      readingPassed: x.reading_passed === null ? 0 : n(x.reading_passed),
      speakingPassed: x.speaking_passed === null ? 0 : n(x.speaking_passed),
      lastActive: (x.last_active as string) ?? null,
    })),
  };
}
