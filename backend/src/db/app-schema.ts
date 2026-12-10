import {
  pgTable, text, integer, real, boolean, timestamp, jsonb, uuid, primaryKey, bigserial, index,
} from "drizzle-orm/pg-core";
import { learners as user } from "./learners-schema";

/** Study streams (Computer Science, Mechanical, ...). */
export const streams = pgTable("streams", {
  id: text("id").primaryKey(), // e.g. "cs"
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  accentColor: text("accent_color").notNull(), // hex, used by the app UI
  icon: text("icon").notNull().default("book"), // key from STREAM_ICONS
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true), // hidden from the app's stream picker when false
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** Admin-editable app settings (key -> JSON value). See lib/domain/settings.ts. */
export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedBy: text("updated_by"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** The 10-level ladder shared by every stream. */
export const levels = pgTable("levels", {
  level: integer("level").primaryKey(), // 1..10
  readingName: text("reading_name").notNull(), // "Easiest · Simple Words"
  readingProfile: text("reading_profile").notNull(), // "Short 1-clause sentences · ..."
  readingThreshold: integer("reading_threshold").notNull(), // 60..96
  targetParagraphs: integer("target_paragraphs").notNull(),
  targetWords: integer("target_words").notNull(),
  targetWordsPerSentence: integer("target_words_per_sentence").notNull(),
});

/** Learner profile kept next to the auth user. */
export const profiles = pgTable("profiles", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  streamId: text("stream_id").references(() => streams.id),
  uiLanguage: text("ui_language").notNull().default("en"), // en | hi
  xp: integer("xp").notNull().default(0),
  streakCount: integer("streak_count").notNull().default(0),
  lastPracticeDate: text("last_practice_date"), // YYYY-MM-DD in Asia/Kolkata
  dailyGoal: integer("daily_goal").notNull().default(2),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type ParagraphAudio = {
  url: string;
  /** Word timings for karaoke highlighting, at 1.0x speed. */
  timings: { word: string; offsetMs: number; durationMs: number }[];
};

/** One reading passage per stream and level (drafts allowed). */
export const passages = pgTable("passages", {
  id: uuid("id").primaryKey().defaultRandom(),
  streamId: text("stream_id").notNull().references(() => streams.id),
  level: integer("level").notNull().references(() => levels.level),
  title: text("title").notNull(),
  paragraphs: jsonb("paragraphs").$type<string[]>().notNull(),
  wordCount: integer("word_count").notNull().default(0),
  mainWordCount: integer("main_word_count").notNull().default(0),
  status: text("status").notNull().default("draft"), // draft | published
  audio: jsonb("audio").$type<ParagraphAudio[] | null>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [index("passages_stream_level_idx").on(t.streamId, t.level)]);

/** One speaking task per level (same for every stream). */
export const speakingTasks = pgTable("speaking_tasks", {
  level: integer("level").primaryKey().references(() => levels.level),
  name: text("name").notNull(), // "Icebreaker"
  title: text("title").notNull(), // "Level 1 · Comfort & Simple Q&A"
  stimulusType: text("stimulus_type").notNull(), // chat | image | video
  mediaUrl: text("media_url"),
  mediaCaption: text("media_caption"),
  coachPrompt: text("coach_prompt").notNull(),
  goal: text("goal").notNull(),
  prompts: jsonb("prompts").$type<string[]>().notNull(),
  rubric: text("rubric").notNull(),
  languageMode: text("language_mode").notNull(), // bilingual | english
  accuracyTarget: integer("accuracy_target").notNull(),
  englishTarget: integer("english_target").notNull(), // 0 = no requirement
  requiredResponses: integer("required_responses").notNull().default(1),
  phase: integer("phase").notNull(), // 1 comfort, 2 bridge gate, 3 strict English
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type ScoredWord = { text: string; main: boolean; correct: boolean; score: number | null };
export type ParagraphResult = {
  index: number;
  words: ScoredWord[];
  mainTotal: number;
  mainCorrect: number;
  fluency: number | null;
  completeness: number | null;
  audioUrl: string | null;
  /** Which provider scored it (azure | speechsuper); missing on older attempts. */
  scoredBy?: string;
};

export const readingAttempts = pgTable("reading_attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  passageId: uuid("passage_id").notNull().references(() => passages.id),
  streamId: text("stream_id").notNull(),
  level: integer("level").notNull(),
  status: text("status").notNull().default("in_progress"), // in_progress | completed
  paragraphResults: jsonb("paragraph_results").$type<ParagraphResult[]>().notNull().default([]),
  mainTotal: integer("main_total").notNull().default(0),
  mainCorrect: integer("main_correct").notNull().default(0),
  accuracy: real("accuracy"),
  redWords: jsonb("red_words").$type<string[]>().notNull().default([]),
  passed: boolean("passed").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
}, (t) => [index("reading_attempts_user_idx").on(t.userId, t.createdAt)]);

export const speakingAttempts = pgTable("speaking_attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  level: integer("level").notNull(),
  prompt: text("prompt").notNull(),
  transcript: text("transcript").notNull(),
  answerAccuracy: integer("answer_accuracy").notNull(),
  englishRatio: integer("english_ratio").notNull(),
  tips: jsonb("tips").$type<string[]>().notNull().default([]),
  followUps: jsonb("follow_ups").$type<string[]>().notNull().default([]),
  audioUrl: text("audio_url"),
  durationSec: real("duration_sec"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("speaking_attempts_user_idx").on(t.userId, t.createdAt)]);

/** Best result per learner, track and level. */
export const levelProgress = pgTable("level_progress", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  track: text("track").notNull(), // reading | speaking
  level: integer("level").notNull(),
  bestScore: real("best_score").notNull().default(0),
  bestEnglishRatio: real("best_english_ratio"),
  attempts: integer("attempts").notNull().default(0),
  goodResponses: integer("good_responses").notNull().default(0),
  status: text("status").notNull().default("in_progress"), // in_progress | passed
  lastActivityAt: timestamp("last_activity_at").notNull().defaultNow(),
  passedAt: timestamp("passed_at"),
}, (t) => [primaryKey({ columns: [t.userId, t.track, t.level] })]);

/** Per-learner word history, for "recurring red words". */
export const wordStats = pgTable("word_stats", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  word: text("word").notNull(),
  missCount: integer("miss_count").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  lastSeenAt: timestamp("last_seen_at").notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.word] })]);

/**
 * Access to paid levels. Payments are not built yet: admins grant rows here.
 * The payments module will later insert rows with source = "play_purchase".
 */
export const entitlements = pgTable("entitlements", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // level | all_access
  level: integer("level"),
  source: text("source").notNull(), // admin_grant | play_purchase | promo
  expiresAt: timestamp("expires_at"),
  revokedAt: timestamp("revoked_at"),
  grantedBy: text("granted_by"),
  note: text("note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("entitlements_user_idx").on(t.userId)]);

/** Cached AI pronunciation for single words. */
export const wordAudio = pgTable("word_audio", {
  word: text("word").primaryKey(),
  url: text("url").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Analytics events sent by the app and the server. */
export const events = pgTable("events", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: text("user_id"),
  name: text("name").notNull(),
  props: jsonb("props").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("events_name_time_idx").on(t.name, t.createdAt), index("events_user_idx").on(t.userId)]);

export const auditLog = pgTable("audit_log", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  actorId: text("actor_id").notNull(),
  actorEmail: text("actor_email").notNull(),
  action: text("action").notNull(),
  target: text("target"),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

