import { defaultStreamId } from "@/lib/domain/settings";
import { and, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { route, requireUser } from "@/lib/api";
import { levelStates } from "@/lib/domain/access";
import { ensureProfile, todayIST } from "@/lib/domain/progress";
import { catalog, passageStats, publishedPassages, sampleSentence } from "@/lib/domain/views";

/** Everything the Home tab needs in one call. */
export const GET = route(async (req) => {
  const user = await requireUser(req);
  const profile = await ensureProfile(user.id);
  const streamId = profile.streamId ?? (await defaultStreamId());
  const [{ streams, levels, pricing }, reading, speaking, passages] = await Promise.all([
    catalog(),
    levelStates(user.id, "reading"),
    levelStates(user.id, "speaking"),
    publishedPassages(streamId),
  ]);

  // Today's practice for the daily goal ring.
  const start = new Date(`${todayIST()}T00:00:00+05:30`);
  const [r, s] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(schema.readingAttempts)
      .where(and(eq(schema.readingAttempts.userId, user.id), eq(schema.readingAttempts.status, "completed"), gte(schema.readingAttempts.createdAt, start))),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.speakingAttempts)
      .where(and(eq(schema.speakingAttempts.userId, user.id), gte(schema.speakingAttempts.createdAt, start))),
  ]);

  return Response.json({
    profile: { ...profile, streamId },
    streams,
    pricing,
    readingCurrentLevel: reading.current,
    speakingCurrentLevel: speaking.current,
    levelsPassed: reading.states.filter((x) => x.state === "passed").length,
    today: { reading: r[0].n, speaking: s[0].n, goal: profile.dailyGoal },
    levels: levels.map((l) => {
      const st = reading.states[l.level - 1];
      const p = passages.get(l.level);
      return {
        level: l.level,
        name: l.readingName,
        profile: l.readingProfile,
        threshold: l.readingThreshold,
        state: st.state,
        bestScore: st.bestScore,
        attempts: st.attempts,
        passage: p ? { title: p.title, sample: sampleSentence(p.paragraphs), ...passageStats(p.paragraphs, p.wordCount) } : null,
      };
    }),
  });
});
