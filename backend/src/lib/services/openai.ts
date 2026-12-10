import { env } from "@/env";

async function chatJson<T>(system: string, user: string, schemaName: string, schema: object): Promise<T> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.openaiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: env.openaiModel,
      temperature: 0.2,
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
      response_format: { type: "json_schema", json_schema: { name: schemaName, strict: true, schema } },
    }),
  });
  if (!res.ok) throw new Error(`OpenAI error ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { choices: { message: { content: string } }[] };
  return JSON.parse(json.choices[0].message.content) as T;
}

/** Speech-to-text that copes with English, Hindi and Hinglish. Hindi is written in Roman script. */
export async function transcribe(audio: Blob, fileName: string, bilingual: boolean): Promise<string> {
  const form = new FormData();
  form.append("file", audio, fileName);
  form.append("model", env.openaiTranscribeModel);
  form.append(
    "prompt",
    bilingual
      ? "Indian engineering student speaking English, Hindi or Hinglish. Write Hindi words in Roman script (e.g. 'mera naam Aarav hai')."
      : "Indian engineering student speaking English about a technical topic.",
  );
  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.openaiKey}` },
    body: form,
  });
  if (!res.ok) throw new Error(`OpenAI transcription error ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { text: string };
  return json.text.trim();
}

export type SpeakingGrade = { answer_accuracy: number; english_ratio: number; tips: string[]; follow_up_questions: string[] };

export async function gradeSpeaking(input: {
  level: number; title: string; coachPrompt: string; prompt: string; caption: string | null;
  rubric: string; languageMode: string; transcript: string;
}): Promise<SpeakingGrade> {
  const system = `You are a warm, encouraging spoken-English coach for Indian first-year engineering students.
Grade one spoken answer (a speech-to-text transcript, so ignore punctuation and small recognition errors).
Return:
- answer_accuracy: integer 0-100 using the rubric.
- english_ratio: integer 0-100, the percentage of spoken words that are English (Hindi words in Roman or Devanagari script count as non-English; technical terms and names count as English).
- tips: 2-3 short, specific, friendly tips (max 18 words each)${input.languageMode === "bilingual" ? ", written in simple English" : ""}.
- follow_up_questions: 2-3 short adaptive questions that build on what the student said.
An empty or off-topic answer scores below 20.`;
  const user = `Level ${input.level}: ${input.title}
Coach prompt: ${input.coachPrompt}
Focused question: ${input.prompt}
${input.caption ? `Stimulus shown to the student: ${input.caption}\n` : ""}Rubric: ${input.rubric}
Transcript: """${input.transcript}"""`;
  const out = await chatJson<SpeakingGrade>(system, user, "speaking_grade", {
    type: "object",
    additionalProperties: false,
    required: ["answer_accuracy", "english_ratio", "tips", "follow_up_questions"],
    properties: {
      answer_accuracy: { type: "integer" },
      english_ratio: { type: "integer" },
      tips: { type: "array", items: { type: "string" } },
      follow_up_questions: { type: "array", items: { type: "string" } },
    },
  });
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  return { ...out, answer_accuracy: clamp(out.answer_accuracy), english_ratio: clamp(out.english_ratio) };
}

export async function draftPassage(input: {
  stream: string; level: number; levelName: string; profile: string;
  paragraphs: number; words: number; wordsPerSentence: number; topicHint?: string;
}): Promise<{ title: string; paragraphs: string[] }> {
  const system = `You write graded reading passages for Indian engineering and management students practising reading English aloud.
Write original, factually correct content. No lists, headings, quotes, abbreviations in brackets, or numerals with units that are hard to read aloud.`;
  const user = `Stream: ${input.stream}
Level ${input.level} of 10: ${input.levelName} — ${input.profile}
Write exactly ${input.paragraphs} paragraphs, about ${input.words} words in total, average about ${input.wordsPerSentence} words per sentence.
${input.topicHint ? `Topic: ${input.topicHint}` : "Pick a core topic from this stream suitable for the level."}`;
  return chatJson(system, user, "passage", {
    type: "object",
    additionalProperties: false,
    required: ["title", "paragraphs"],
    properties: { title: { type: "string" }, paragraphs: { type: "array", items: { type: "string" } } },
  });
}
