import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { route, requireUser, HttpError } from "@/lib/api";
import { levelStates } from "@/lib/domain/access";
import { fileUrl } from "@/lib/services/storage";

export const GET = route(async (req, ctx: { params: Promise<{ level: string }> }) => {
  const user = await requireUser(req);
  const level = Number((await ctx.params).level);
  const [task] = await db.select().from(schema.speakingTasks).where(eq(schema.speakingTasks.level, level));
  if (!task) throw new HttpError(404, "Level not found", "not_found");
  const { states } = await levelStates(user.id, "speaking");
  const st = states[level - 1];
  const [progress] = await db.select().from(schema.levelProgress).where(and(
    eq(schema.levelProgress.userId, user.id), eq(schema.levelProgress.track, "speaking"), eq(schema.levelProgress.level, level)));
  const recent = await db.select().from(schema.speakingAttempts)
    .where(and(eq(schema.speakingAttempts.userId, user.id), eq(schema.speakingAttempts.level, level)))
    .orderBy(desc(schema.speakingAttempts.createdAt)).limit(5);
  const { rubric: _rubric, ...publicTask } = task;
  void _rubric;
  return Response.json({
    task: { ...publicTask, mediaUrl: await fileUrl(publicTask.mediaUrl) },
    state: st.state,
    progress: {
      bestScore: progress?.bestScore ?? null,
      bestEnglishRatio: progress?.bestEnglishRatio ?? null,
      goodResponses: progress?.goodResponses ?? 0,
      requiredResponses: task.requiredResponses,
      attempts: progress?.attempts ?? 0,
    },
    recent: recent.map((r) => ({ id: r.id, prompt: r.prompt, transcript: r.transcript, answerAccuracy: r.answerAccuracy, englishRatio: r.englishRatio, tips: r.tips, followUps: r.followUps, createdAt: r.createdAt })),
  });
});
