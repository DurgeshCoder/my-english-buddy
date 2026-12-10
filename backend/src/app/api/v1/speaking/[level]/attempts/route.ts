import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings } from "@/lib/domain/settings";
import { route, requireUser, HttpError } from "@/lib/api";
import { canOpen, levelStates } from "@/lib/domain/access";
import { logEvent, recordPractice, upsertLevelProgress } from "@/lib/domain/progress";
import { gradeSpeaking, transcribe } from "@/lib/services/openai";
import { putBlob } from "@/lib/services/storage";

export const maxDuration = 60;

/**
 * Scores one spoken answer.
 * multipart/form-data: "audio" (WAV 16 kHz mono, up to ~90 s), "prompt" (the focused question),
 * optional "durationSec".
 */
export const POST = route(async (req, ctx: { params: Promise<{ level: string }> }) => {
  const user = await requireUser(req);
  const level = Number((await ctx.params).level);
  if (!(await canOpen(user.id, "speaking", level))) throw new HttpError(403, "This level is locked", "locked");
  const [task] = await db.select().from(schema.speakingTasks).where(eq(schema.speakingTasks.level, level));
  if (!task) throw new HttpError(404, "Level not found", "not_found");

  const form = await req.formData();
  const file = form.get("audio");
  const prompt = String(form.get("prompt") ?? task.prompts[0] ?? "").slice(0, 300);
  const durationSec = Number(form.get("durationSec") ?? 0) || null;
  if (!(file instanceof Blob) || file.size < 1000) throw new HttpError(400, "Recording is empty. Please try again.", "empty_audio");
  if (file.size > 6_000_000) throw new HttpError(413, "Answer is too long. Keep it under 90 seconds.", "too_long");

  const bilingual = task.languageMode === "bilingual";
  const transcript = await transcribe(file, "answer.wav", bilingual);
  if (transcript.split(/\s+/).filter(Boolean).length < 2) {
    throw new HttpError(422, "We couldn't hear an answer. Speak a little louder and try again.", "no_speech");
  }
  const grade = await gradeSpeaking({
    level, title: task.title, coachPrompt: task.coachPrompt, prompt, caption: task.mediaCaption,
    rubric: task.rubric, languageMode: task.languageMode, transcript,
  });

  let audioUrl: string | null = null;
  if ((await getSettings()).storeRecordings) {
    try {
      audioUrl = await putBlob(`recordings/speaking/${user.id}`, `speaking-l${level}.wav`, file);
    } catch (e) { console.error("recording upload failed", e); }
  }

  const [saved] = await db.insert(schema.speakingAttempts).values({
    userId: user.id, level, prompt, transcript, audioUrl, durationSec,
    answerAccuracy: grade.answer_accuracy, englishRatio: grade.english_ratio,
    tips: grade.tips.slice(0, 3), followUps: grade.follow_up_questions.slice(0, 3),
  }).returning({ id: schema.speakingAttempts.id });

  const good = grade.answer_accuracy >= task.accuracyTarget && grade.english_ratio >= task.englishTarget;
  const before = (await levelStates(user.id, "speaking")).states[level - 1].state === "passed";
  const [prev] = await db.select().from(schema.levelProgress).where(and(
    eq(schema.levelProgress.userId, user.id), eq(schema.levelProgress.track, "speaking"), eq(schema.levelProgress.level, level)));
  const goodSoFar = (prev?.goodResponses ?? 0) + (good ? 1 : 0);
  const passed = good && goodSoFar >= task.requiredResponses;
  await upsertLevelProgress({
    userId: user.id, track: "speaking", level, score: grade.answer_accuracy,
    englishRatio: grade.english_ratio, passed, goodResponse: good,
  });
  const newlyPassed = passed && !before;
  const xp = 10 + (good ? 5 : 0) + (newlyPassed ? 50 : 0);
  const practice = await recordPractice(user.id, xp);
  await logEvent(user.id, "speaking_attempt", { level, accuracy: grade.answer_accuracy, englishRatio: grade.english_ratio, good });
  if (newlyPassed) await logEvent(user.id, "level_passed", { track: "speaking", level, accuracy: grade.answer_accuracy });

  return Response.json({
    id: saved.id,
    transcript,
    answerAccuracy: grade.answer_accuracy,
    englishRatio: grade.english_ratio,
    accuracyTarget: task.accuracyTarget,
    englishTarget: task.englishTarget,
    goodResponse: good,
    goodResponses: goodSoFar,
    requiredResponses: task.requiredResponses,
    passed: passed || before,
    newlyPassed,
    tips: grade.tips.slice(0, 3),
    followUps: grade.follow_up_questions.slice(0, 3),
    xpEarned: xp,
    streak: practice.streak,
  });
});
