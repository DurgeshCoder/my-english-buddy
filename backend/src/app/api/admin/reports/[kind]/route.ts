import { sql } from "drizzle-orm";
import { db } from "@/db";
import { currentUser } from "@/lib/auth";
import { roleFor } from "@/lib/admin";

const REPORTS: Record<string, { file: string; query: ReturnType<typeof sql> }> = {
  learners: {
    file: "learners",
    query: sql`SELECT u.name, u.email, p.stream_id AS stream, p.xp, p.streak_count AS streak, u.created_at AS joined,
      (SELECT max(level) FROM level_progress lp WHERE lp.user_id=u.id AND lp.track='reading' AND lp.status='passed') AS reading_level_passed,
      (SELECT max(level) FROM level_progress lp WHERE lp.user_id=u.id AND lp.track='speaking' AND lp.status='passed') AS speaking_level_passed,
      (SELECT round(avg(accuracy)::numeric,1) FROM reading_attempts a WHERE a.user_id=u.id AND a.status='completed') AS mean_reading_accuracy,
      (SELECT max(created_at) FROM events e WHERE e.user_id=u.id) AS last_active
      FROM learners u LEFT JOIN profiles p ON p.user_id=u.id
      WHERE NOT EXISTS (SELECT 1 FROM staff s WHERE s.email = u.email) ORDER BY u.created_at DESC`,
  },
  "reading-attempts": {
    file: "reading_attempts",
    query: sql`SELECT u.email, a.stream_id AS stream, a.level, ps.title, a.accuracy, a.main_correct, a.main_total, a.passed,
      jsonb_array_length(a.red_words) AS red_words, array_to_string(ARRAY(SELECT jsonb_array_elements_text(a.red_words)), ' ') AS red_word_list, a.completed_at
      FROM reading_attempts a JOIN learners u ON u.id=a.user_id JOIN passages ps ON ps.id=a.passage_id
      WHERE a.status='completed' ORDER BY a.completed_at DESC`,
  },
  "speaking-attempts": {
    file: "speaking_attempts",
    query: sql`SELECT u.email, s.level, s.prompt, s.answer_accuracy, s.english_ratio, s.transcript, s.created_at
      FROM speaking_attempts s JOIN learners u ON u.id=s.user_id ORDER BY s.created_at DESC`,
  },
  "level-progress": {
    file: "level_progress",
    query: sql`SELECT u.email, p.stream_id AS stream, lp.track, lp.level, lp.best_score, lp.best_english_ratio, lp.attempts, lp.status, lp.passed_at, lp.last_activity_at
      FROM level_progress lp JOIN learners u ON u.id=lp.user_id LEFT JOIN profiles p ON p.user_id=lp.user_id
      ORDER BY u.email, lp.track, lp.level`,
  },
};

function csvCell(v: unknown) {
  if (v === null || v === undefined) return "";
  const s = v instanceof Date ? v.toISOString() : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV export for admins and viewers. */
export async function GET(_req: Request, ctx: { params: Promise<{ kind: string }> }) {
  const user = await currentUser();
  if (!user || !(await roleFor(user.email))) return new Response("Forbidden", { status: 403 });
  const report = REPORTS[(await ctx.params).kind];
  if (!report) return new Response("Unknown report", { status: 404 });
  const r = await db.execute(report.query);
  const rows = r.rows as Record<string, unknown>[];
  const cols = r.fields?.map((f) => f.name) ?? Object.keys(rows[0] ?? {});
  const body = "﻿" + [cols.join(","), ...rows.map((row) => cols.map((c) => csvCell(row[c])).join(","))].join("\n");
  const date = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${report.file}_${date}.csv"` },
  });
}
