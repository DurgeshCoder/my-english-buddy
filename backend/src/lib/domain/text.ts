/**
 * Text helpers for reading passages. Simple connectors are skipped when scoring,
 * so the score reflects the main content words (as on the web prototype).
 */
export const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "nor", "so", "yet", "of", "in", "on", "at", "to", "by", "for", "with",
  "from", "into", "onto", "as", "is", "am", "are", "was", "were", "be", "been", "it", "its", "this", "that",
  "these", "those", "if", "than", "then", "there", "their", "they", "them", "he", "she", "his", "her", "we",
  "our", "you", "your", "i", "my", "me", "do", "does", "did", "has", "have", "had", "not", "no", "can", "will",
]);

/** Lower-case, keep letters/digits, internal hyphens and apostrophes. */
export function normalize(word: string): string {
  return word
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
}

/** Display tokens of a paragraph, split on whitespace (punctuation stays attached). */
export function tokens(paragraph: string): string[] {
  return paragraph.split(/\s+/).filter(Boolean);
}

export function isMainWord(token: string): boolean {
  const n = normalize(token);
  if (!n || /^\d+([.,]\d+)?%?$/.test(n)) return false;
  return !STOP_WORDS.has(n);
}

export function countWords(paragraphs: string[]) {
  let words = 0;
  let main = 0;
  for (const p of paragraphs) for (const t of tokens(p)) {
    words++;
    if (isMainWord(t)) main++;
  }
  return { words, main };
}

/** Unique main words in passage order, for the "Main Words & Pronunciation" list. */
export function mainWordList(paragraphs: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of paragraphs) for (const t of tokens(p)) {
    const n = normalize(t);
    if (isMainWord(t) && !seen.has(n)) {
      seen.add(n);
      out.push(n);
    }
  }
  return out;
}

/** Parses paragraphs typed in the admin dashboard (blank line between paragraphs). */
export function splitParagraphs(text: string): string[] {
  return text.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
}
