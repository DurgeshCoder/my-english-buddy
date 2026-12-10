import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

/** Settings admins can change in /admin/settings/app. */
export type AppSettings = {
  freeLevels: number; // levels 1..N are free
  unlockAllLevels: boolean; // testing: every level open for everyone
  levelPriceInr: number; // shown in the app's unlock sheet
  monthlyPriceInr: number;
  defaultDailyGoal: number; // practice sessions per day for new learners
  storeRecordings: boolean; // keep learner recordings in object storage
  scoringProvider: ScoringProviderId; // who scores reading pronunciation
};

export type ScoringProviderId = "azure" | "speechsuper";

const DEFAULTS: AppSettings = {
  freeLevels: Number(process.env.FREE_LEVELS ?? 3),
  unlockAllLevels: process.env.UNLOCK_ALL_LEVELS === "true",
  levelPriceInr: 21,
  monthlyPriceInr: 99,
  defaultDailyGoal: 2,
  storeRecordings: process.env.STORE_RECORDINGS === "true",
  scoringProvider: process.env.SCORING_PROVIDER === "speechsuper" ? "speechsuper" : "azure",
};

let cache: { at: number; value: AppSettings } | null = null;

/** Current settings (database values over defaults), cached for 30 seconds. */
export async function getSettings(): Promise<AppSettings> {
  if (cache && Date.now() - cache.at < 30_000) return cache.value;
  const rows = await db.select().from(schema.appSettings);
  const value = { ...DEFAULTS } as Record<string, unknown>;
  for (const r of rows) if (r.key in DEFAULTS) value[r.key] = r.value;
  cache = { at: Date.now(), value: value as AppSettings };
  return cache.value;
}

export async function saveSettings(patch: Partial<AppSettings>, by: string) {
  for (const [key, value] of Object.entries(patch)) {
    await db.insert(schema.appSettings).values({ key, value, updatedBy: by })
      .onConflictDoUpdate({ target: schema.appSettings.key, set: { value, updatedBy: by, updatedAt: new Date() } });
  }
  cache = null;
}

/** Streams from the database, in display order. */
export async function getStreams(opts: { activeOnly?: boolean } = {}) {
  const rows = await db.select().from(schema.streams).orderBy(asc(schema.streams.sortOrder), asc(schema.streams.name));
  return opts.activeOnly ? rows.filter((r) => r.active) : rows;
}

export async function getLevels() {
  return db.select().from(schema.levels).orderBy(asc(schema.levels.level));
}

export async function streamExists(id: string, activeOnly = true) {
  const [s] = await db.select().from(schema.streams).where(eq(schema.streams.id, id));
  return Boolean(s && (!activeOnly || s.active));
}

/** Stream for learners who haven't picked one yet: the first visible stream. */
export async function defaultStreamId() {
  const [first] = await getStreams({ activeOnly: true });
  return first?.id ?? "cs";
}
