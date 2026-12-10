import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings } from "@/lib/domain/settings";
import { route, requireUser, HttpError } from "@/lib/api";
import { assessPronunciation } from "@/lib/services/azure-speech";
import { putObject } from "@/lib/services/storage";
import { scoreParagraph } from "@/lib/domain/reading";

export const maxDuration = 60;

/**
 * Scores one paragraph recording.
 * multipart/form-data with field "audio": WAV, 16 kHz, mono, 16-bit PCM, up to ~55 seconds.
 */
export const POST = route(async (req, ctx: { params: Promise<{ id: string; index: string }> }) => {
  const user = await requireUser(req);
  const { id, index: indexStr } = await ctx.params;
  const index = Number(indexStr);
  const [attempt] = await db.select().from(schema.readingAttempts)
    .where(and(eq(schema.readingAttempts.id, id), eq(schema.readingAttempts.userId, user.id)));
  if (!attempt) throw new HttpError(404, "Attempt not found", "not_found");
  if (attempt.status !== "in_progress") throw new HttpError(409, "Attempt already completed", "completed");
  const [passage] = await db.select().from(schema.passages).where(eq(schema.passages.id, attempt.passageId));
  if (!Number.isInteger(index) || index < 0 || index >= passage.paragraphs.length) throw new HttpError(400, "Invalid paragraph", "invalid_input");

  const form = await req.formData();
  const file = form.get("audio");
  if (!(file instanceof Blob) || file.size < 1000) throw new HttpError(400, "Recording is empty. Please try again.", "empty_audio");
  if (file.size > 4_000_000) throw new HttpError(413, "Recording is too long. Read one paragraph at a time.", "too_long");
  const bytes = await file.arrayBuffer();

  const assessment = await assessPronunciation(bytes, "audio/wav; codecs=audio/pcm; samplerate=16000", passage.paragraphs[index]);
  if (!assessment.words.length) {
    throw new HttpError(422, "We couldn't hear you clearly. Move to a quieter place and read again.", "no_speech");
  }

  let audioUrl: string | null = null;
  if ((await getSettings()).storeRecordings) {
    try {
      audioUrl = await putObject(`recordings/reading/${user.id}`, `${id}-p${index + 1}.wav`, Buffer.from(bytes), "audio/wav");
    } catch (e) { console.error("recording upload failed", e); }
  }

  const result = scoreParagraph(index, passage.paragraphs[index], assessment, audioUrl);
  const others = attempt.paragraphResults.filter((r) => r.index !== index);
  const paragraphResults = [...others, result].sort((a, b) => a.index - b.index);
  await db.update(schema.readingAttempts).set({ paragraphResults }).where(eq(schema.readingAttempts.id, id));

  return Response.json({
    paragraph: result,
    accuracy: result.mainTotal ? Math.round((result.mainCorrect / result.mainTotal) * 1000) / 10 : 0,
    done: paragraphResults.length,
    total: passage.paragraphs.length,
  });
});
