/** Starting content. Admins edit all of it later from /admin/content. */

const BASE_RUBRIC =
  "Score 0-100. Relevance to the prompt (40), completeness: covers the points asked (30), clarity and grammar for this level (20), structure: clear beginning and end (10).";

export const SPEAKING_TASKS = [
  {
    level: 1, name: "Icebreaker", title: "Level 1 · Comfort & Simple Q&A", stimulusType: "chat", phase: 1,
    coachPrompt: "Hello! Take a deep breath. You can reply in English, Hindi, or both. Tell me: what is your name, and how is your day going so far?",
    goal: "Remove hesitation. Answer simple questions until you feel relaxed.",
    prompts: ["What is your name and hometown?", "What did you eat for breakfast today?", "Which subject do you enjoy most?"],
    rubric: `${BASE_RUBRIC} Be generous: any relevant answer of 1-2 sentences in English, Hindi or Hinglish scores at least 60.`,
    languageMode: "bilingual", accuracyTarget: 50, englishTarget: 0, requiredResponses: 3,
  },
  {
    level: 2, name: "Self-Intro", title: "Level 2 · Guided Self-Introduction", stimulusType: "chat", phase: 1,
    coachPrompt: "Great start! Now introduce yourself. Pick a topic below and speak for 30 seconds. English and Hindi are both fine.",
    goal: "Build fluency talking about familiar personal topics.",
    prompts: ["Tell me about your family", "Tell me about your education", "What are your hobbies?", "What is your aim in life?", "Tell me about your friends"],
    rubric: `${BASE_RUBRIC} Expect 3-5 connected sentences about the chosen topic.`,
    languageMode: "bilingual", accuracyTarget: 55, englishTarget: 0, requiredResponses: 3,
  },
  {
    level: 3, name: "Picture Story", title: "Level 3 · Picture Story Narration", stimulusType: "image", phase: 2,
    mediaCaption: "Engineering student helping a neighbour inspect a rooftop solar panel and water pump",
    coachPrompt: "Look at the picture. Narrate the story of what is happening, who the characters are, and how they solve the problem.",
    goal: "Use the story prompts. Aim to shift toward 90% English.",
    prompts: ["Who are the two people in the scene?", "What problem are they trying to solve?", "How does the story end positively?"],
    rubric: `${BASE_RUBRIC} The answer should describe the picture described in the caption.`,
    languageMode: "bilingual", accuracyTarget: 60, englishTarget: 90, requiredResponses: 1,
  },
  {
    level: 4, name: "Video Q&A", title: "Level 4 · Action Video & Follow-Up Q&A", stimulusType: "video", phase: 2,
    mediaCaption: "Two university students testing an autonomous rover on a lab track",
    coachPrompt: "Watch the clip, then describe what happens and answer the questions.",
    goal: "Repeat Levels 3 and 4 until you reach 60% accuracy and 90% English.",
    prompts: ["Describe the main action in the clip", "What is each student doing?", "What happens if the sensor reads an obstacle?"],
    rubric: `${BASE_RUBRIC} The answer should describe the video described in the caption.`,
    languageMode: "bilingual", accuracyTarget: 60, englishTarget: 90, requiredResponses: 1,
  },
  {
    level: 5, name: "Workplace", title: "Level 5 · Workplace Problem Story", stimulusType: "image", phase: 3,
    mediaCaption: "Technician inspecting a rooftop solar pump after a homeowner reported low water pressure",
    coachPrompt: "You are the technician in this picture. Narrate the full situation, strictly in English.",
    goal: "Narrate the full situation strictly in English.",
    prompts: ["State the initial problem clearly", "Explain how you reassure the homeowner", "Describe the final repair step"],
    rubric: `${BASE_RUBRIC} Expect a structured workplace narrative: problem, action, result.`,
    languageMode: "english", accuracyTarget: 65, englishTarget: 95, requiredResponses: 1,
  },
  {
    level: 6, name: "Cause & Effect", title: "Level 6 · Cause & Effect Incident Clip", stimulusType: "video", phase: 3,
    mediaCaption: "A lab incident where a sensor fault stops an automated line, and the team fixes it",
    coachPrompt: "Watch the incident clip. Explain what caused it, what happened next, and how the team fixed it.",
    goal: "Narrate cause and effect strictly in English.",
    prompts: ["Identify the root cause in the clip", "Explain the immediate consequence", "Summarize the team's fix"],
    rubric: `${BASE_RUBRIC} Reward clear cause-and-effect language (because, as a result, therefore).`,
    languageMode: "english", accuracyTarget: 70, englishTarget: 95, requiredResponses: 1,
  },
  {
    level: 7, name: "Dilemma", title: "Level 7 · Multi-Perspective Dilemma", stimulusType: "image", phase: 3,
    mediaCaption: "A team choosing between a quick fix and a long-term upgrade for a failing machine",
    coachPrompt: "Your team must choose between a quick fix and a long-term upgrade. Compare both and recommend one.",
    goal: "Justify a balanced decision strictly in English.",
    prompts: ["Summarize Option A (quick fix)", "Summarize Option B (long-term upgrade)", "Defend your final recommendation"],
    rubric: `${BASE_RUBRIC} Reward balanced comparison and a justified recommendation.`,
    languageMode: "english", accuracyTarget: 75, englishTarget: 95, requiredResponses: 1,
  },
  {
    level: 8, name: "Process", title: "Level 8 · Technical Process Walkthrough", stimulusType: "video", phase: 3,
    mediaCaption: "Step-by-step setup and test of an autonomous rover in a lab",
    coachPrompt: "Walk me through the process shown in the clip, step by step, as if training a new team member.",
    goal: "Deliver a clear technical walkthrough in English.",
    prompts: ["Pre-flight hardware check", "Telemetry and sensor pairing", "Live track validation and logging"],
    rubric: `${BASE_RUBRIC} Reward ordered steps with sequencing words (first, next, finally) and technical accuracy.`,
    languageMode: "english", accuracyTarget: 80, englishTarget: 95, requiredResponses: 1,
  },
  {
    level: 9, name: "Persuasion", title: "Level 9 · Abstract Scenario & Persuasion", stimulusType: "image", phase: 3,
    mediaCaption: "A village that could benefit from a low-cost water purification project",
    coachPrompt: "Persuade a funding committee to support the project in this picture.",
    goal: "Present a persuasive argument strictly in English.",
    prompts: ["Hook: state the human need", "Evidence: connect the visual story to impact", "Call to action for funding"],
    rubric: `${BASE_RUBRIC} Reward a persuasive structure: hook, evidence, call to action.`,
    languageMode: "english", accuracyTarget: 85, englishTarget: 95, requiredResponses: 1,
  },
  {
    level: 10, name: "Exec Brief", title: "Level 10 · Engineering Graduate Executive Brief", stimulusType: "video", phase: 3,
    mediaCaption: "Autonomous systems executive briefing clip",
    coachPrompt: "Brief the leadership team on this project: summary, key trade-off, and your recommendation.",
    goal: "Master executive-level technical narration in English.",
    prompts: ["Executive 2-sentence summary", "Key latency or reliability trade-off", "Production readiness recommendation"],
    rubric: `${BASE_RUBRIC} Hold to an executive standard: concise, quantified where possible, decisive.`,
    languageMode: "english", accuracyTarget: 90, englishTarget: 95, requiredResponses: 1,
  },
];

/** Hand-written starter passages (Computer Science, Levels 1-3). Others are drafted with AI from /admin. */
export const STARTER_PASSAGES = [
  {
    streamId: "cs", level: 1, title: "How Computers Store Letters and Numbers",
    paragraphs: [
      "Computers send small packets of data from one machine to another. Each packet is a tiny piece of a bigger message. The packets travel fast over wires and through the air. When they arrive, the computer puts them back in order.",
      "Inside a computer, every letter is a number. The letter A has one number, and the letter B has another. The computer stores these numbers as ones and zeros. We call each one or zero a bit.",
      "Eight bits make one byte. A short word needs only a few bytes. A photo needs many more bytes. This is why big files take longer to send.",
    ],
  },
  {
    streamId: "cs", level: 2, title: "Understanding Files, Folders, and Memory",
    paragraphs: [
      "Servers store files in memory and reply when a user asks for a page. A file can hold text, pictures, music, or code. Each file has a name and a type, so the computer knows how to open it.",
      "Folders help us keep files in order. A folder can hold many files and even other folders. This tree of folders makes it easy to find a file later, just like labels on shelves in a library.",
      "Memory and storage are not the same thing. Memory is fast but forgets everything when the power goes off. Storage is slower, but it keeps files safe for years. A good program uses both in a smart way.",
    ],
  },
  {
    streamId: "cs", level: 3, title: "Step-by-Step Instructions in Daily Algorithms",
    paragraphs: [
      "Each computer follows clear rules so messages arrive in the right order. A list of rules like this is called an algorithm. People use algorithms every day without noticing, for example when they follow a recipe or the directions to a new place.",
      "A good algorithm has a clear start, a fixed set of steps, and a clear end. Consider making tea: boil the water, add the leaves, wait three minutes, and then pour the tea through a strainer. If the steps change order, the result is different.",
      "Programmers write algorithms so that computers can repeat a task perfectly. Sorting a list of names, searching for a contact, or finding the shortest route on a map all depend on careful step-by-step thinking. Learning to break a problem into small steps is the first skill of every programmer.",
    ],
  },
];
