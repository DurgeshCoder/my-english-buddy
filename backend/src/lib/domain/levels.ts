/** Default curriculum data for the seed. After seeding, admins edit levels in /admin/settings/levels. */
/** Default streams for the seed. After seeding, admins manage streams in /admin/settings/streams. */
export const STREAMS = [
  { id: "cs", name: "Computer Science", accentColor: "#4F7CFF", icon: "cpu", sortOrder: 1 },
  { id: "mech", name: "Mechanical Engineering", accentColor: "#FF8A3D", icon: "cog", sortOrder: 2 },
  { id: "eee", name: "Electrical & Electronics", accentColor: "#F5B700", icon: "zap", sortOrder: 3 },
  { id: "biotech", name: "Biotechnology", accentColor: "#2BB673", icon: "dna", sortOrder: 4 },
  { id: "civil", name: "Civil Engineering", accentColor: "#8C6CF0", icon: "building", sortOrder: 5 },
  { id: "mgmt", name: "Management", accentColor: "#E0528A", icon: "briefcase", sortOrder: 6 },
];

/** Icon keys a stream can use. The admin shows Lucide icons; the Android app maps them to Material icons. */
export const STREAM_ICONS = ["cpu", "cog", "zap", "dna", "building", "briefcase", "book", "flask", "code", "globe", "leaf", "stethoscope", "scale", "palette", "calculator", "plane"] as const;

export const LEVELS = [
  { level: 1, readingName: "Easiest · Simple Words", readingProfile: "Short 1-clause sentences · 1–2 syllable everyday words", targetParagraphs: 3, targetWords: 138, targetWordsPerSentence: 7 },
  { level: 2, readingName: "Beginner · Basic Terms", readingProfile: "Clear compound sentences · common domain nouns", targetParagraphs: 3, targetWords: 162, targetWordsPerSentence: 9 },
  { level: 3, readingName: "Elementary · Structured Prose", readingProfile: "Descriptive flow · mild 2–3 syllable vocabulary", targetParagraphs: 3, targetWords: 188, targetWordsPerSentence: 11 },
  { level: 4, readingName: "Pre-Intermediate · Technical Nouns", readingProfile: "Multi-step explanations · introductory technical terms", targetParagraphs: 4, targetWords: 214, targetWordsPerSentence: 13 },
  { level: 5, readingName: "Intermediate · Connected Clauses", readingProfile: "Cause-and-effect clauses · 3-syllable terminology", targetParagraphs: 4, targetWords: 236, targetWordsPerSentence: 15 },
  { level: 6, readingName: "Upper-Intermediate · Academic Prose", readingProfile: "Subordinating clauses · dense multi-syllable words", targetParagraphs: 4, targetWords: 248, targetWordsPerSentence: 17 },
  { level: 7, readingName: "Advanced · Dense Clauses", readingProfile: "Abstract phrasing · 4-syllable technical vocabulary", targetParagraphs: 4, targetWords: 266, targetWordsPerSentence: 19 },
  { level: 8, readingName: "Pre-Graduate · Research Style", readingProfile: "Nested clauses · formal nominalized phrasing", targetParagraphs: 4, targetWords: 279, targetWordsPerSentence: 21 },
  { level: 9, readingName: "Graduate · Journal Rigor", readingProfile: "High lexical density · specialized compound terms", targetParagraphs: 4, targetWords: 291, targetWordsPerSentence: 23 },
  { level: 10, readingName: "Engineering Graduate · Peak Complexity", readingProfile: "Multi-clause theoretical prose · 4–6 syllable terms", targetParagraphs: 4, targetWords: 298, targetWordsPerSentence: 25 },
].map((l) => ({ ...l, readingThreshold: 60 + 4 * (l.level - 1) }));

export const MAX_LEVEL = 10;
/** A main word counts as correct when Azure reports no error and accuracy ≥ this. */
export const WORD_PASS_SCORE = 60;
