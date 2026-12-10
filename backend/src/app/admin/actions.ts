"use server";
import { providerStatus } from "@/lib/services/pronunciation";
import { revalidatePath } from "next/cache";
import { describeError } from "@/lib/errors";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit, requireAdmin } from "@/lib/admin";
import { countWords, splitParagraphs } from "@/lib/domain/text";
import { getLevels, getStreams, saveSettings, type AppSettings } from "@/lib/domain/settings";
import { STREAM_ICONS } from "@/lib/domain/levels";
import { draftPassage } from "@/lib/services/openai";
import { generatePassageAudio } from "@/lib/domain/passage-audio";

// ---------- Access grants (until payments are built) ----------

export async function grantAccess(formData: FormData) {
  const me = await requireAdmin("admin");
  const userId = String(formData.get("userId"));
  const kind = String(formData.get("kind")) === "all_access" ? "all_access" : "level";
  const level = kind === "level" ? Number(formData.get("level")) : null;
  const days = Number(formData.get("days") || 0);
  const note = String(formData.get("note") ?? "").slice(0, 200) || null;
  if (kind === "level" && (!level || level < 1 || level > 10)) throw new Error("Choose a level");
  const expiresAt = days > 0 ? new Date(Date.now() + days * 86_400_000) : null;
  await db.insert(schema.entitlements).values({ userId, kind, level, source: "admin_grant", expiresAt, grantedBy: me.email, note });
  await audit(me, "access.grant", userId, { kind, level, days, note });
  revalidatePath(`/admin/learners/${userId}`);
}

export async function revokeAccess(formData: FormData) {
  const me = await requireAdmin("admin");
  const id = String(formData.get("id"));
  const userId = String(formData.get("userId"));
  await db.update(schema.entitlements).set({ revokedAt: new Date() }).where(eq(schema.entitlements.id, id));
  await audit(me, "access.revoke", userId, { entitlementId: id });
  revalidatePath(`/admin/learners/${userId}`);
}

// ---------- Passages ----------

const PassageInput = z.object({
  id: z.string().optional(),
  streamId: z.string().trim().min(1),
  level: z.coerce.number().int().min(1).max(10),
  title: z.string().trim().min(3).max(140),
  body: z.string().min(20),
  status: z.enum(["draft", "published"]),
});

export async function savePassage(formData: FormData) {
  const me = await requireAdmin("editor");
  const input = PassageInput.parse(Object.fromEntries(formData));
  if (!(await getStreams()).some((s) => s.id === input.streamId)) throw new Error("Unknown stream");
  const paragraphs = splitParagraphs(input.body);
  if (paragraphs.length < 1 || paragraphs.length > 6) throw new Error("Use 1 to 6 paragraphs, separated by a blank line.");
  const { words, main } = countWords(paragraphs);
  const values = { streamId: input.streamId, level: input.level, title: input.title, paragraphs, wordCount: words, mainWordCount: main, status: input.status, updatedAt: new Date() };
  let id = input.id && input.id !== "new" ? input.id : null;
  if (id) {
    const [old] = await db.select().from(schema.passages).where(eq(schema.passages.id, id));
    const textChanged = !old || JSON.stringify(old.paragraphs) !== JSON.stringify(paragraphs);
    // Text changed: old read-aloud audio no longer matches.
    await db.update(schema.passages).set({ ...values, ...(textChanged ? { audio: null } : {}) }).where(eq(schema.passages.id, id));
  } else {
    const [row] = await db.insert(schema.passages).values(values).returning({ id: schema.passages.id });
    id = row.id;
  }
  if (input.status === "published") {
    // Only one published passage per stream and level.
    const others = await db.select({ id: schema.passages.id }).from(schema.passages)
      .where(and(eq(schema.passages.streamId, input.streamId), eq(schema.passages.level, input.level), eq(schema.passages.status, "published")));
    for (const o of others) if (o.id !== id) await db.update(schema.passages).set({ status: "draft" }).where(eq(schema.passages.id, o.id));
  }
  await audit(me, input.id && input.id !== "new" ? "passage.update" : "passage.create", id, { streamId: input.streamId, level: input.level, status: input.status, words });
  revalidatePath("/admin/content");
  redirect(`/admin/content/passages/${id}?saved=1`);
}

export async function deletePassage(formData: FormData) {
  const me = await requireAdmin("editor");
  const id = String(formData.get("id"));
  const used = await db.select({ id: schema.readingAttempts.id }).from(schema.readingAttempts).where(eq(schema.readingAttempts.passageId, id)).limit(1);
  if (used.length) throw new Error("Learners have attempts on this passage. Set it to draft instead of deleting.");
  await db.delete(schema.passages).where(eq(schema.passages.id, id));
  await audit(me, "passage.delete", id);
  revalidatePath("/admin/content");
  redirect("/admin/content");
}

/** Returns { error } instead of throwing so the message survives production builds. */
export async function aiDraftPassage(streamId: string, level: number, topic: string): Promise<{ title: string; body: string } | { error: string }> {
  await requireAdmin("editor");
  const s = (await getStreams()).find((x) => x.id === streamId);
  const l = (await getLevels()).find((x) => x.level === level);
  if (!s || !l) return { error: "Choose a stream and level" };
  try {
    const d = await draftPassage({
      stream: s.name, level, levelName: l.readingName, profile: l.readingProfile,
      paragraphs: l.targetParagraphs, words: l.targetWords, wordsPerSentence: l.targetWordsPerSentence,
      topicHint: topic || undefined,
    });
    return { title: d.title, body: d.paragraphs.join("\n\n") };
  } catch (e) {
    console.error("[admin] AI draft failed", e);
    return { error: describeError(e).forAdmin };
  }
}

export async function makePassageAudio(id: string): Promise<{ error?: string; paragraphs?: number }> {
  const me = await requireAdmin("editor");
  try {
    const audio = await generatePassageAudio(id);
    await audit(me, "passage.audio", id);
    revalidatePath(`/admin/content/passages/${id}`);
    return { paragraphs: audio.length };
  } catch (e) {
    console.error("[admin] audio generation failed", e);
    return { error: describeError(e).forAdmin };
  }
}

// ---------- Speaking tasks ----------

const TaskInput = z.object({
  level: z.coerce.number().int().min(1).max(10),
  name: z.string().trim().min(2).max(40),
  title: z.string().trim().min(3).max(120),
  stimulusType: z.enum(["chat", "image", "video"]),
  mediaUrl: z.string().trim().max(500), // object key in storage (or a full URL)
  mediaCaption: z.string().trim().max(300),
  coachPrompt: z.string().trim().min(5).max(600),
  goal: z.string().trim().min(3).max(300),
  prompts: z.string().min(3),
  rubric: z.string().trim().min(10).max(2000),
  languageMode: z.enum(["bilingual", "english"]),
  accuracyTarget: z.coerce.number().int().min(0).max(100),
  englishTarget: z.coerce.number().int().min(0).max(100),
  requiredResponses: z.coerce.number().int().min(1).max(10),
});

export async function saveSpeakingTask(formData: FormData) {
  const me = await requireAdmin("editor");
  const t = TaskInput.parse(Object.fromEntries(formData));
  const prompts = t.prompts.split("\n").map((p) => p.trim()).filter(Boolean).slice(0, 8);
  await db.update(schema.speakingTasks).set({
    ...t, prompts, mediaUrl: t.mediaUrl || null, mediaCaption: t.mediaCaption || null, updatedAt: new Date(),
  }).where(eq(schema.speakingTasks.level, t.level));
  await audit(me, "speaking_task.update", `L${t.level}`, { name: t.name });
  revalidatePath("/admin/content");
  redirect(`/admin/content/speaking/${t.level}?saved=1`);
}


// ---------- Admin users ----------

const ROLES = ["none", "viewer", "editor", "admin"] as const;

/** Gives an email dashboard access (they sign in at /admin/login), or removes it with role "none". */
export async function setRole(formData: FormData) {
  const me = await requireAdmin("admin");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = z.enum(ROLES).parse(formData.get("role"));
  if (!email.includes("@")) throw new Error("Enter an email address");
  if (email === me.email && role !== "admin") throw new Error("You can't remove your own admin role.");
  if (role === "none") {
    await db.delete(schema.staff).where(eq(schema.staff.email, email));
  } else {
    await db.insert(schema.staff).values({ email, role, addedBy: me.email })
      .onConflictDoUpdate({ target: schema.staff.email, set: { role } });
  }
  await audit(me, "admin.set_role", email, { role });
  revalidatePath("/admin/users");
}

// ---------- Streams ----------

const StreamInput = z.object({
  originalId: z.string().optional(),
  id: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9-]{1,30}$/, "ID: 2-31 lowercase letters, digits or dashes, starting with a letter"),
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(200).default(""),
  accentColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Colour must look like #4F7CFF"),
  icon: z.enum(STREAM_ICONS),
  sortOrder: z.coerce.number().int().min(0).max(999),
  active: z.string().optional(),
});

export async function saveStream(formData: FormData) {
  const me = await requireAdmin("admin");
  const v = StreamInput.parse(Object.fromEntries(formData));
  const values = { name: v.name, description: v.description, accentColor: v.accentColor.toUpperCase(), icon: v.icon, sortOrder: v.sortOrder, active: v.active === "on", updatedAt: new Date() };
  if (v.originalId) {
    // The ID is the key learners and passages point to, so it can't change after creation.
    await db.update(schema.streams).set(values).where(eq(schema.streams.id, v.originalId));
    await audit(me, "stream.update", v.originalId, values);
  } else {
    const [exists] = await db.select().from(schema.streams).where(eq(schema.streams.id, v.id));
    if (exists) throw new Error(`A stream with ID "${v.id}" already exists`);
    await db.insert(schema.streams).values({ id: v.id, ...values });
    await audit(me, "stream.create", v.id, values);
  }
  revalidatePath("/admin/settings/streams");
}

export async function deleteStream(id: string) {
  const me = await requireAdmin("admin");
  const [p] = await db.select({ n: schema.profiles.userId }).from(schema.profiles).where(eq(schema.profiles.streamId, id)).limit(1);
  const [ps] = await db.select({ n: schema.passages.id }).from(schema.passages).where(eq(schema.passages.streamId, id)).limit(1);
  if (p || ps) throw new Error("This stream has learners or passages. Hide it instead of deleting.");
  await db.delete(schema.streams).where(eq(schema.streams.id, id));
  await audit(me, "stream.delete", id);
  revalidatePath("/admin/settings/streams");
}

// ---------- Levels ----------

const LevelInput = z.object({
  readingName: z.string().trim().min(2).max(80),
  readingProfile: z.string().trim().min(2).max(160),
  readingThreshold: z.coerce.number().int().min(1).max(100),
  targetParagraphs: z.coerce.number().int().min(1).max(6),
  targetWords: z.coerce.number().int().min(30).max(800),
  targetWordsPerSentence: z.coerce.number().int().min(3).max(40),
});

export async function saveLevels(formData: FormData) {
  const me = await requireAdmin("admin");
  const levels = await getLevels();
  const changes: Record<number, unknown> = {};
  for (const l of levels) {
    const v = LevelInput.parse({
      readingName: formData.get(`readingName_${l.level}`),
      readingProfile: formData.get(`readingProfile_${l.level}`),
      readingThreshold: formData.get(`readingThreshold_${l.level}`),
      targetParagraphs: formData.get(`targetParagraphs_${l.level}`),
      targetWords: formData.get(`targetWords_${l.level}`),
      targetWordsPerSentence: formData.get(`targetWordsPerSentence_${l.level}`),
    });
    const changed = (Object.keys(v) as (keyof typeof v)[]).some((k) => v[k] !== l[k]);
    if (changed) {
      await db.update(schema.levels).set(v).where(eq(schema.levels.level, l.level));
      changes[l.level] = v;
    }
  }
  if (Object.keys(changes).length) await audit(me, "levels.update", null, changes as Record<string, unknown>);
  revalidatePath("/admin/settings/levels");
  return Object.keys(changes).length;
}

// ---------- App settings ----------

const SettingsInput = z.object({
  freeLevels: z.coerce.number().int().min(0).max(10),
  levelPriceInr: z.coerce.number().int().min(0).max(100000),
  monthlyPriceInr: z.coerce.number().int().min(0).max(100000),
  defaultDailyGoal: z.coerce.number().int().min(1).max(10),
  unlockAllLevels: z.string().optional(),
  storeRecordings: z.string().optional(),
  scoringProvider: z.enum(["azure", "speechsuper"]),
});

export async function saveAppSettings(formData: FormData) {
  const me = await requireAdmin("admin");
  const v = SettingsInput.parse(Object.fromEntries(formData));
  const patch: Partial<AppSettings> = {
    freeLevels: v.freeLevels, levelPriceInr: v.levelPriceInr, monthlyPriceInr: v.monthlyPriceInr, defaultDailyGoal: v.defaultDailyGoal,
    unlockAllLevels: v.unlockAllLevels === "on", storeRecordings: v.storeRecordings === "on",
    scoringProvider: v.scoringProvider,
  };
  const provider = providerStatus().find((p) => p.id === v.scoringProvider)!;
  if (!provider.configured) {
    throw new Error(`Add ${provider.envKeys.join(" and ")} to backend/.env and restart the server before switching to ${provider.name}.`);
  }
  await saveSettings(patch, me.email);
  await audit(me, "settings.update", null, patch);
  revalidatePath("/admin/settings/app");
}
