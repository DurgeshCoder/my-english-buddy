import { and, eq, isNull, or, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings } from "./settings";
import { MAX_LEVEL } from "./levels";

/** Levels this learner may open (payment-wise). Order of passing is checked separately. */
export async function entitledLevels(userId: string): Promise<Set<number>> {
  const out = new Set<number>();
  const settings = await getSettings();
  for (let l = 1; l <= Math.min(settings.freeLevels, MAX_LEVEL); l++) out.add(l);
  if (settings.unlockAllLevels) {
    for (let l = 1; l <= MAX_LEVEL; l++) out.add(l);
    return out;
  }
  const rows = await db
    .select()
    .from(schema.entitlements)
    .where(and(
      eq(schema.entitlements.userId, userId),
      isNull(schema.entitlements.revokedAt),
      or(isNull(schema.entitlements.expiresAt), gt(schema.entitlements.expiresAt, new Date())),
    ));
  for (const r of rows) {
    if (r.kind === "all_access") for (let l = 1; l <= MAX_LEVEL; l++) out.add(l);
    else if (r.level) out.add(r.level);
  }
  return out;
}

export type LevelState = "passed" | "current" | "locked_order" | "locked_payment";

/**
 * Status of each level on a track: a level opens when the previous one is passed
 * and the learner is entitled to it (free or granted).
 */
export async function levelStates(userId: string, track: "reading" | "speaking") {
  const [entitled, progress] = await Promise.all([
    entitledLevels(userId),
    db.select().from(schema.levelProgress).where(and(eq(schema.levelProgress.userId, userId), eq(schema.levelProgress.track, track))),
  ]);
  const byLevel = new Map(progress.map((p) => [p.level, p]));
  const states: { level: number; state: LevelState; bestScore: number | null; attempts: number; lastActivityAt: Date | null; bestEnglishRatio: number | null }[] = [];
  let previousPassed = true;
  for (let l = 1; l <= MAX_LEVEL; l++) {
    const p = byLevel.get(l);
    let state: LevelState;
    if (p?.status === "passed") state = "passed";
    else if (!previousPassed) state = "locked_order";
    else if (!entitled.has(l)) state = "locked_payment";
    else state = "current";
    states.push({ level: l, state, bestScore: p?.bestScore ?? null, attempts: p?.attempts ?? 0, lastActivityAt: p?.lastActivityAt ?? null, bestEnglishRatio: p?.bestEnglishRatio ?? null });
    previousPassed = state === "passed";
  }
  const current = states.find((s) => s.state === "current" || s.state === "locked_payment")?.level ?? MAX_LEVEL;
  return { states, current };
}

export async function canOpen(userId: string, track: "reading" | "speaking", level: number) {
  const { states } = await levelStates(userId, track);
  const s = states.find((x) => x.level === level);
  return s ? s.state === "passed" || s.state === "current" : false;
}
