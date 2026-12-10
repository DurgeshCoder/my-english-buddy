import { defaultStreamId } from "@/lib/domain/settings";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { route, requireUser, HttpError } from "@/lib/api";
import { canOpen } from "@/lib/domain/access";
import { ensureProfile, logEvent } from "@/lib/domain/progress";
import { publishedPassages } from "@/lib/domain/views";

const Body = z.object({ level: z.number().int().min(1).max(10) });

/** Starts a reading attempt. The app then uploads one recording per paragraph. */
export const POST = route(async (req) => {
  const user = await requireUser(req);
  const { level } = Body.parse(await req.json());
  if (!(await canOpen(user.id, "reading", level))) throw new HttpError(403, "This level is locked", "locked");
  const profile = await ensureProfile(user.id);
  const streamId = profile.streamId ?? (await defaultStreamId());
  const passage = (await publishedPassages(streamId)).get(level);
  if (!passage) throw new HttpError(404, "No passage for this level yet", "no_passage");
  const [attempt] = await db.insert(schema.readingAttempts)
    .values({ userId: user.id, passageId: passage.id, streamId, level })
    .returning({ id: schema.readingAttempts.id });
  const previous = await db.select({ n: schema.readingAttempts.id }).from(schema.readingAttempts)
    .where(and(eq(schema.readingAttempts.userId, user.id), eq(schema.readingAttempts.passageId, passage.id)))
    .orderBy(desc(schema.readingAttempts.createdAt));
  await logEvent(user.id, "reading_attempt_started", { level, streamId, attemptNumber: previous.length });
  return Response.json({ attemptId: attempt.id, paragraphs: passage.paragraphs.length });
});
