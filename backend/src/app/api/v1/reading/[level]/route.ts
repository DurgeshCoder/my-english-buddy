import { defaultStreamId } from "@/lib/domain/settings";
import { and, count, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { env } from "@/env";
import { route, requireUser, HttpError } from "@/lib/api";
import { levelStates } from "@/lib/domain/access";
import { ensureProfile } from "@/lib/domain/progress";
import { publishedPassages } from "@/lib/domain/views";
import { mainWordList, tokens, isMainWord } from "@/lib/domain/text";
import { generatePassageAudio, withAudioUrls } from "@/lib/domain/passage-audio";

/** The passage for a level in the learner's stream, ready for the Reading Studio. */
export const GET = route(async (req, ctx: { params: Promise<{ level: string }> }) => {
  const user = await requireUser(req);
  const level = Number((await ctx.params).level);
  if (!Number.isInteger(level) || level < 1 || level > 10) throw new HttpError(400, "Invalid level", "invalid_input");
  const profile = await ensureProfile(user.id);
  const streamId = profile.streamId ?? (await defaultStreamId());

  const { states } = await levelStates(user.id, "reading");
  const st = states[level - 1];
  if (st.state === "locked_order") throw new HttpError(403, `Pass Level ${level - 1} first`, "locked_order");
  if (st.state === "locked_payment") throw new HttpError(402, `Level ${level} is locked`, "locked_payment");

  const passage = (await publishedPassages(streamId)).get(level);
  if (!passage) throw new HttpError(404, "This level's passage for your stream is coming soon.", "no_passage");

  let audio = passage.audio;
  if (!audio && env.hasAzure) {
    try { audio = await generatePassageAudio(passage.id); } catch (e) { console.error("audio generation failed", e); }
  }
  const [lvl] = await db.select().from(schema.levels).where(eq(schema.levels.level, level));
  const [{ attempts }] = await db.select({ attempts: count() }).from(schema.readingAttempts)
    .where(and(eq(schema.readingAttempts.userId, user.id), eq(schema.readingAttempts.passageId, passage.id), eq(schema.readingAttempts.status, "completed")));

  return Response.json({
    passage: {
      id: passage.id,
      title: passage.title,
      streamId,
      level,
      levelName: lvl.readingName,
      paragraphs: passage.paragraphs.map((p) => tokens(p).map((t) => ({ text: t, main: isMainWord(t) }))),
      paragraphTexts: passage.paragraphs,
      wordCount: passage.wordCount,
      mainWordCount: passage.mainWordCount,
      mainWords: mainWordList(passage.paragraphs),
      audio: await withAudioUrls(audio),
    },
    threshold: lvl.readingThreshold,
    bestScore: st.bestScore,
    passed: st.state === "passed",
    attempts,
  });
});
