import { sql } from "drizzle-orm";
import { db } from "@/db";
import type { ParagraphResult, ScoredWord } from "@/db/app-schema";
import type { AssessmentResult } from "@/lib/services/azure-speech";
import { isMainWord, normalize, tokens } from "./text";
import { WORD_PASS_SCORE } from "./levels";

/**
 * Maps Azure's word-level result back onto the paragraph's display tokens.
 * Azure (with miscue detection) returns reference words in order, plus Insertion
 * entries for extra words. Hyphenated tokens may come back as separate words.
 */
export function scoreParagraph(index: number, paragraph: string, result: AssessmentResult, audioUrl: string | null): ParagraphResult {
  const display = tokens(paragraph);
  // Sub-words of each display token, e.g. "fault-tolerant" -> ["fault", "tolerant"].
  const subs: { token: number; norm: string }[] = [];
  display.forEach((t, i) => {
    const parts = normalize(t).split(/[-/]/).filter(Boolean);
    (parts.length ? parts : [normalize(t)]).forEach((p) => subs.push({ token: i, norm: p }));
  });

  const azure = result.words.filter((w) => w.errorType !== "Insertion");
  const subScore: ({ ok: boolean; score: number | null } | null)[] = subs.map(() => null);
  let ptr = 0;
  for (const w of azure) {
    if (ptr >= subs.length) break;
    const n = normalize(w.word);
    // Look a few words ahead in case Azure split or merged words differently.
    let match = -1;
    for (let k = ptr; k < Math.min(subs.length, ptr + 4); k++) {
      if (subs[k].norm === n) { match = k; break; }
    }
    const at = match >= 0 ? match : ptr;
    const ok = w.errorType === "None" && (w.accuracy ?? 0) >= WORD_PASS_SCORE;
    subScore[at] = { ok, score: w.accuracy };
    ptr = at + 1;
  }

  const words: ScoredWord[] = display.map((text, i) => {
    const mine = subs.map((s, k) => ({ s, k })).filter(({ s }) => s.token === i).map(({ k }) => subScore[k]);
    const heard = mine.filter((m): m is { ok: boolean; score: number | null } => m !== null);
    const correct = heard.length === mine.length && heard.every((m) => m.ok);
    const scores = heard.map((m) => m.score).filter((s): s is number => s !== null);
    return {
      text,
      main: isMainWord(text),
      correct,
      score: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    };
  });
  const main = words.filter((w) => w.main);
  return {
    index,
    words,
    mainTotal: main.length,
    mainCorrect: main.filter((w) => w.correct).length,
    fluency: result.fluency,
    completeness: result.completeness,
    audioUrl,
  };
}

/** Red (misread) main words of an attempt, unique, normalized. */
export function redWordsOf(results: ParagraphResult[]): string[] {
  const set = new Set<string>();
  for (const r of results) for (const w of r.words) if (w.main && !w.correct) set.add(normalize(w.text));
  return [...set].filter(Boolean);
}

export async function updateWordStats(userId: string, results: ParagraphResult[]) {
  const miss = new Map<string, number>();
  const hit = new Map<string, number>();
  for (const r of results) for (const w of r.words) {
    if (!w.main) continue;
    const n = normalize(w.text);
    if (!n) continue;
    (w.correct ? hit : miss).set(n, ((w.correct ? hit : miss).get(n) ?? 0) + 1);
  }
  const rows = [...new Set([...miss.keys(), ...hit.keys()])].map((word) => ({ word, miss: miss.get(word) ?? 0, hit: hit.get(word) ?? 0 }));
  if (!rows.length) return;
  // One round trip for all words.
  await db.execute(sql`
    INSERT INTO word_stats (user_id, word, miss_count, correct_count, last_seen_at)
    SELECT ${userId}, x.word, x.miss, x.hit, now()
    FROM json_to_recordset(${JSON.stringify(rows)}::json) AS x(word text, miss int, hit int)
    ON CONFLICT (user_id, word) DO UPDATE SET
      miss_count = word_stats.miss_count + EXCLUDED.miss_count,
      correct_count = word_stats.correct_count + EXCLUDED.correct_count,
      last_seen_at = now()`);
}
