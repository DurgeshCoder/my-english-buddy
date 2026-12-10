import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { route, requireUser } from "@/lib/api";
import { getAuth } from "@/lib/auth";
import { ensureProfile, logEvent } from "@/lib/domain/progress";
import { streamExists } from "@/lib/domain/settings";
import { HttpError } from "@/lib/api";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const profile = await ensureProfile(user.id);
  const [learner] = await db.select().from(schema.learners).where(eq(schema.learners.id, user.id));
  return Response.json({
    user: { id: user.id, name: learner?.name || user.name, email: user.email, image: user.image, isGuest: false },
    profile,
  });
});

const Patch = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  streamId: z.string().trim().min(1).max(40).optional(),
  uiLanguage: z.enum(["en", "hi"]).optional(),
  dailyGoal: z.number().int().min(1).max(10).optional(),
});

export const PATCH = route(async (req) => {
  const user = await requireUser(req);
  const body = Patch.parse(await req.json());
  if (body.streamId && !(await streamExists(body.streamId))) throw new HttpError(400, "Unknown stream", "invalid_input");
  await ensureProfile(user.id);
  const { name, ...profile } = body;
  if (name) await db.update(schema.learners).set({ name }).where(eq(schema.learners.id, user.id));
  if (Object.keys(profile).length) {
    await db.update(schema.profiles).set({ ...profile, updatedAt: new Date() }).where(eq(schema.profiles.userId, user.id));
    if (profile.streamId) await logEvent(user.id, "stream_selected", { streamId: profile.streamId });
  }
  const [p] = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, user.id));
  return Response.json({ profile: p });
});

/** Deletes the learner's data and their Neon Auth account (Play Store requirement). */
export const DELETE = route(async (req) => {
  const user = await requireUser(req);
  await db.delete(schema.learners).where(eq(schema.learners.id, user.id)); // cascades to all learner tables
  try {
    await getAuth().deleteUser({});
  } catch (e) {
    console.error("Neon Auth deleteUser failed; app data was deleted", e);
  }
  await logEvent(null, "account_deleted", {});
  return Response.json({ ok: true });
});
