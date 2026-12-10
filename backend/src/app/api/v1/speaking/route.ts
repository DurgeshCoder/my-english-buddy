import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { route, requireUser } from "@/lib/api";
import { levelStates } from "@/lib/domain/access";

/** Speaking level strip: name, phase, state and targets for L1-L10. */
export const GET = route(async (req) => {
  const user = await requireUser(req);
  const [tasks, { states, current }] = await Promise.all([
    db.select().from(schema.speakingTasks).orderBy(asc(schema.speakingTasks.level)),
    levelStates(user.id, "speaking"),
  ]);
  return Response.json({
    currentLevel: current,
    levels: tasks.map((t) => {
      const s = states[t.level - 1];
      return {
        level: t.level, name: t.name, phase: t.phase, stimulusType: t.stimulusType, languageMode: t.languageMode,
        accuracyTarget: t.accuracyTarget, englishTarget: t.englishTarget,
        state: s.state, bestScore: s.bestScore, bestEnglishRatio: s.bestEnglishRatio, attempts: s.attempts,
      };
    }),
  });
});
