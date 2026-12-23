import {
  buildCopilotResponse,
  validGaps,
  generateId,
  type CopilotContext,
  type CopilotMessage,
} from "./copilot.ts";
import {
  adviceFor,
  careerReply,
  careersReply,
  helpReply,
  higherStudiesReply,
  jobSearchReply,
  placementReply,
  privacyReply,
  scoreMethodReply,
  softSkillsReply,
  strengthsReply,
  studyPlanReply,
  withArticle,
} from "./copilotAnswers.ts";
import { CAREER_EXAMPLES, OFF_TOPIC_EXAMPLES } from "./copilotExamples.ts";
import { definitionTerms, explain, meaningOf } from "./glossary.ts";
import { plainText as clean, trainIntentModel } from "./intentModel.ts";

/**
 * Free, local conversation rules. Facts come only from the signed-in person's GLIDE data;
 * when GLIDE has no answer, the reply says so.
 */

export type Topic =
  | "learn"
  | "gaps"
  | "readiness"
  | "project"
  | "market"
  | "certifications"
  | "interview"
  | "resume"
  | "portfolio"
  | "motivation"
  | "simulator"
  | "strengths"
  | "careers"
  | "score_method"
  | "study_plan"
  | "job_search"
  | "placement_prep"
  | "soft_skills"
  | "higher_studies"
  | "salary"
  | "help"
  | "privacy";

export interface ChatContext extends CopilotContext {
  firstName?: string;
  targetCareer: string;
  careerDomain: string;
  skills?: string[];
  unsetLevels?: number;
  readiness?: { score: number; parts: Array<{ label: string; score: number }> };
  hiring?: {
    city: { name: string; changePercent: number } | null;
    career: { career: string; category: string; changePercent: number } | null;
    skills: Array<{ skill: string; changePercent: number; careerCount: number }>;
    sourceName: string;
  };
  certifications?: Array<{ name: string; provider: string; fit: number }>;
  courses?: Record<string, Array<{ title: string; provider: string }>>;
  /** Strongest first. */
  strengths?: Array<{ skill: string; percent: number | null; evidence: string[] }>;
  /** Best match first. */
  careers?: Array<{
    role: string;
    match: number;
    matched: string[];
    missing: string[];
    description?: string;
  }>;
}

export interface Reply {
  text: string;
  /** What this reply was about, so that "why?" and "tell me more" make sense. */
  topic?: Topic;
  /** What "yes" means after this reply. */
  offer?: Topic;
  link?: CopilotMessage["link"];
  suggestions?: string[];
}

const guessTopic = trainIntentModel({ ...CAREER_EXAMPLES, off_topic: OFF_TOPIC_EXAMPLES });
/** Below this a question is too unlike the examples to be answered. */
const LIKELY = 0.3;
/** Between this and LIKELY, Copilot asks what was meant instead of guessing. */
const MAYBE = 0.14;
/** Above this a question is clear enough to interrupt something else. */
const SURE = 0.6;
/** Words that point strongly to one topic add this much to the examples' own score. */
const HINT = 0.25;
const HINTS: Array<[RegExp, Topic]> = [
  [/\b(mock|interview)/, "interview"],
  [/\b(readiness|my score|how ready|(am i|i am) ready)\b/, "readiness"],
  [/\b(calculat|formula|worked out|accurate|on what basis|same percent)/, "score_method"],
  [/\b(salary|package|ctc|lpa|stipend|negotiat)/, "salary"],
  [/\b(hiring|demand|vacanc|job market)/, "market"],
  [/\bcertif/, "certifications"],
  [/\b(resume|cv|cover letter)\b/, "resume"],
  [/\bportfolio\b/, "portfolio"],
  [/\b(simulat|what if|what happens if)/, "simulator"],
  [/\b(intern|internships?|recruiter|referral|linkedin)\b/, "job_search"],
  [/\b(placements?|aptitude|group discussion|coding round)\b/, "placement_prep"],
  [/\b(english|viva|public speaking|on stage|confidence|confident)\b/, "soft_skills"],
  [/\b(masters?|mba|mtech|ms|phd|gate|higher (studies|education))\b/, "higher_studies"],
  [/\b(timetable|schedule|study plan|\d+ (day|week|month)s?( study)? plan)\b/, "study_plan"],
  [/\bprojects?\b/, "project"],
  [/\b(gaps?|missing|lack|lacking)\b/, "gaps"],
  [/\b(strengths?|good at|best at|strong points?)\b/, "strengths"],
  [/\b(private|privacy|secure|who can see|my data)\b/, "privacy"],
];

/** The topics that fit a question, best first. Off-topic questions rank under "off_topic". */
function rankTopics(text: string) {
  const hinted = new Set<string>(HINTS.filter(([pattern]) => pattern.test(text)).map(([, topic]) => topic));
  return guessTopic(text)
    .map(({ intent, confidence }) => ({
      topic: intent,
      score: confidence + (hinted.has(intent) ? HINT : 0),
    }))
    .sort((a, b) => b.score - a.score);
}

/** A question Copilot can answer for each topic, offered when it isn't sure what was meant. */
const SUGGESTED: Partial<Record<Topic, string>> = {
  readiness: "How ready am I?",
  score_method: "How is my score calculated?",
  learn: "What should I learn next?",
  study_plan: "Make me a 4-week plan",
  gaps: "What are my skill gaps?",
  strengths: "What are my strengths?",
  careers: "Which careers suit me?",
  market: "How is hiring in my city?",
  project: "Suggest a project",
  certifications: "Which certifications fit me?",
  interview: "Practise an interview",
  resume: "How do I improve my resume?",
  portfolio: "What goes in my portfolio?",
  simulator: "How does the Career Simulator work?",
  job_search: "How do I find an internship?",
  placement_prep: "How do I prepare for placements?",
  soft_skills: "How do I speak with confidence?",
  higher_studies: "Higher studies or a job?",
  privacy: "Who can see my data?",
};

const INTERVIEW_QUESTIONS = [
  "Tell me about yourself in under a minute.",
  "Tell me about a project you are proud of. What was your own part in it?",
  "Describe a problem you got stuck on and how you got past it.",
  "Why do you want to work as {career}?",
  "How would you explain {skill} to someone outside your field?",
  "What would you like to be better at, and what are you doing about it?",
  "Tell me about a time you worked with a difficult teammate. What did you do?",
  "You have two deadlines on the same day. How do you decide what to do first?",
  "Tell me about a mistake you made and what you changed afterwards.",
  "How have you used {skill} to get a real result?",
  "Where do you want to be in three years?",
  "Do you have any questions for us?",
];
const INTERVIEW_TIPS = [
  "Good interviewers listen for a clear start and end, so keep it to present, past, future.",
  "Name what *you* did, not only what the team did, and give one result you can measure.",
  "Use situation, action, result. The action should take most of your time.",
  "Link your reason to something real you have built or studied.",
  "A short everyday example works better than a definition.",
  "Choose something true, then show the step you have already taken.",
  "Never blame the other person. Say what you tried and how it ended.",
  "Explain how you judged what mattered most, and whom you told.",
  "Pick a real but small mistake, and spend most of the answer on what changed.",
  "Say the problem, what you did with the skill, and what improved.",
  "Talk about what you want to learn, and link it to this job.",
  "Always have two questions ready, such as what the first three months look like.",
];

const pick = (options: string[], turn: number) => options[turn % options.length];
const signed = (value: number) => `${value > 0 ? "+" : ""}${Number(value.toFixed(1))}%`;

const CRISIS = /\b(kill myself|suicid|end my life|want to die|dont want to live|self harm|hurt myself)/;
const CRISIS_REPLY =
  "I'm really sorry you're feeling this much pain. Please talk to someone now. In India, Tele-MANAS is free, day and night: call **14416**. If you're in danger, call **112**. If you can, also tell someone near you. Career questions can wait.";

function smallTalk(prompt: string, context: ChatContext, turn: number): Reply | null {
  const name = context.firstName ? `, ${context.firstName}` : "";
  const hello = context.firstName ? ` ${context.firstName}` : "";
  // Stage fright and a rejected resume have their own, more useful answers.
  const practical = /\b(resume|cv|speak|speaking|stage|present|presentations?|english|interview|viva)\b/.test(
    prompt,
  );
  if (
    !practical &&
    /\b(stress|stressed|anxious|anxiety|overwhelm|depress|worried|scared|nervous|burn ?out)/.test(prompt)
  )
    return {
      text: pick(
        [
          `That sounds heavy${name}. A lot of students feel this way, and it doesn't mean you're behind. Shall we make it smaller and pick just one thing for this week?`,
          `I hear you${name}. Take a breath; nothing here has to be finished today. If it stays heavy, talk to a friend, a teacher or your college counsellor. Want me to choose one small step?`,
        ],
        turn,
      ),
      topic: "motivation",
      offer: "learn",
    };
  if (
    !practical &&
    /\b(sad|lonely|give up|useless|failure|failed|rejected|demotivat|hopeless|low today)/.test(prompt)
  )
    return {
      text: `I'm sorry${name}. A rejection or a bad day says something about that day, not about you. You already have ${context.skills?.length ? `**${context.skills.length} skills** in your profile` : "a start here"}, and that counts. Want to look at what's going well?`,
      topic: "motivation",
      offer: "readiness",
    };
  if (/\b(motivat|inspire|encourage me|pep talk)/.test(prompt))
    return {
      text: pick(
        [
          `Here's one${name}: you don't need to feel ready to begin. Twenty minutes today beats a perfect plan for Monday. Shall I pick the twenty minutes?`,
          `Small steps add up${name}. One skill, one project, one application at a time. Want your next small step?`,
        ],
        turn,
      ),
      topic: "motivation",
      offer: "learn",
    };
  if (/\b(bored|tired|sleepy|exhausted|cant focus|procrastinat|lazy)/.test(prompt))
    return {
      text: "Then let's keep it light. Rest is allowed. When you're back, try 25 minutes on, 5 minutes off, phone in another room. Want something short to do, like one interview question?",
      topic: "motivation",
      offer: "interview",
    };
  if (/\b(joke|make me laugh|something funny)\b/.test(prompt))
    return {
      text: pick(
        [
          "Why did the resume go to the gym? It wanted stronger bullet points. 😄 Want another, or shall we get back to work?",
          'An interviewer asked, "What\'s your biggest weakness?" The candidate said, "Honesty." "I don\'t think that\'s a weakness." "I don\'t care what you think." 😄',
          "My favourite exercise is running… away from deadlines. 😄 Speaking of which, how are yours?",
        ],
        turn,
      ),
    };
  if (/\b(thank|thanks|thx|dhanyavad|shukriya|dhanyavaada)/.test(prompt))
    return {
      text: pick(
        [
          `You're welcome${name}! 🙂 Anything else on your mind?`,
          "Happy to help! Come back any time.",
          "Glad that was useful. What's next?",
        ],
        turn,
      ),
    };
  if (/\b(bye|good ?night|see you|gotta go|talk later|ttyl)\b/.test(prompt))
    return {
      text: pick(
        [`Bye${name}! Good luck with everything.`, "Take care! I'll be here when you need me."],
        turn,
      ),
    };
  if (
    /\b(are you (a |an )?(real|human|robot|bot|ai|chatgpt|person)|who are you|what are you$|your name)\b/.test(
      prompt,
    )
  )
    return {
      text: "I'm GLIDE's Copilot. I'm a helper with built-in rules, not a person and not a large AI model like ChatGPT. I'm good at one thing: talking about *your* skills, scores and next steps. For general questions I may not have an answer. What shall we look at?",
    };
  if (/\b(who (made|built|created) you|your creator)\b/.test(prompt))
    return {
      text: "I'm part of GLIDE, built by the GLIDE project team. What about you, what are you building?",
    };
  if (
    /^((im|i am|its|all|doing|feeling|pretty|very|really|not) )*(good|great|fine|awesome|bad|well|ok|okay|mast|badhiya)( thanks| thank you| today)?$/.test(
      prompt,
    ) &&
    !/^(ok|okay)$/.test(prompt)
  )
    return {
      text: pick(
        [
          `Nice, good to hear${name}! Want to use that energy on something? I can pick a next step.`,
          "Great! Shall we look at your progress, or just chat?",
        ],
        turn,
      ),
      offer: "learn",
    };
  if (
    /\b(how are you|how r u|hows it going|how are things|whats up|wassup|sup|kaise ho|kya haal|hegiddira|hegidiya)\b/.test(
      prompt,
    )
  )
    return {
      text: pick(
        [
          `I'm doing well, thanks for asking${name}! How about you? How's your week going?`,
          `All good here${name}! What's keeping you busy these days?`,
        ],
        turn,
      ),
    };
  if (
    /^(hi+|hey+|hello+|hlo|yo|namaste|namaskara|vanakkam|salaam|salam|assalamualaikum|good (morning|afternoon|evening))\b/.test(
      prompt,
    ) &&
    prompt.split(" ").length <= 5
  )
    return {
      text: pick(
        [
          `Hey${hello}! 👋 Good to see you. How's it going?`,
          `Hi${hello}! What's on your mind today?`,
          `Hello again${hello}! Shall we pick up where we left off, or start something new?`,
        ],
        turn,
      ),
    };
  if (
    /\b(you are|youre|ur) (great|awesome|amazing|helpful|smart|cool|the best|nice)|\b(love you|good bot|well done)\b/.test(
      prompt,
    )
  )
    return {
      text: `That's kind of you${name}! 😊 You're doing the hard part, though. What shall we do next?`,
    };
  if (
    /\b(you are|youre|ur) (bad|useless|stupid|dumb|boring|wrong)|\b(not helpful|doesnt help|that is wrong|thats wrong)\b/.test(
      prompt,
    )
  )
    return {
      text: 'Sorry about that. I\'m limited, but I\'d like to get it right. Tell me in a few words what you were after, for example "courses for SQL" or "why is my readiness low".',
    };
  return null;
}

function readinessReply(context: ChatContext): Reply {
  if (!context.readiness)
    return {
      text: "I can't see your readiness score right now. Open Readiness Score once, then ask me again.",
    };
  const parts = [...context.readiness.parts].sort((a, b) => a.score - b.score);
  const [lowest] = parts;
  const best = parts[parts.length - 1];
  const levels = context.unsetLevels
    ? ` One easy win: **${context.unsetLevels} skills have no level**. Set them honestly in the Skill Matrix, and the score will describe you better.`
    : "";
  const advice = adviceFor(lowest.label);
  return {
    text: `You're at **${Math.round(context.readiness.score)}%** for ${context.targetCareer}. Your strongest part is **${best.label}** (${Math.round(best.score)}%), and **${lowest.label}** (${Math.round(lowest.score)}%) holds you back most.${advice ? ` To raise it, ${advice}.` : ""}${levels}\n\nIt's an estimate from your profile, not a promise about jobs. Want to see which skill to work on first?`,
    topic: "readiness",
    offer: "learn",
    link: { label: "Open Readiness Score", to: "/readiness" },
  };
}

function marketReply(context: ChatContext): Reply {
  const { hiring } = context;
  if (!hiring || (!hiring.city && !hiring.career))
    return {
      text: "I don't have hiring figures for your city or career yet. Check that your location is set in Settings.",
    };
  const city = hiring.city
    ? `Hiring in **${hiring.city.name}** is ${signed(hiring.city.changePercent)} on last year. `
    : "";
  const career = hiring.career
    ? `For your field (${hiring.career.category}) it's **${signed(hiring.career.changePercent)}** across India. `
    : "";
  const [top] = [...hiring.skills].sort((a, b) => b.changePercent - a.changePercent);
  const skill = top
    ? `Among the skills you need, careers using **${top.skill}** are growing most (${signed(top.changePercent)}).`
    : "";
  return {
    text: `${city}${career}${skill}\n\nThat's from ${hiring.sourceName}; it follows activity on one job site, not every job. Shall I suggest what to learn with this in mind?`,
    topic: "market",
    offer: "learn",
    link: { label: "Open Market Pulse", to: "/market" },
  };
}

function interviewReply(context: ChatContext, history: CopilotMessage[]): Reply {
  const asked = history.filter((message) => message.topic === "interview").length;
  const index = asked % INTERVIEW_QUESTIONS.length;
  const question = INTERVIEW_QUESTIONS[index]
    .replace("{career}", withArticle(context.targetCareer))
    .replace("{skill}", context.skills?.[0] ?? "your main subject");
  return {
    text: `Let's practise. Imagine I'm the interviewer:\n\n**${question}**\n\nType your answer as you would say it. I'll give you a tip and the next question. Say "stop" when you've had enough.`,
    topic: "interview",
  };
}

function interviewFollowUp(prompt: string, context: ChatContext, history: CopilotMessage[]): Reply {
  if (/^(stop|enough|quit|exit|no|done)\b/.test(prompt))
    return {
      text: "Good session! Practising out loud helps even more than typing. What would you like to do now?",
    };
  const asked = history.filter((message) => message.topic === "interview").length;
  const words = prompt.split(" ").length;
  const length =
    words < 15
      ? "That's quite short. Aim for four or five sentences with one real example."
      : words > 180
        ? "There's a lot in there. Try to say it in about a minute."
        : "Good length.";
  const example = !/\b(i|my)\b/.test(prompt)
    ? ' Say "I" more, so your own part is clear.'
    : words >= 15 && !/\d|\b(result|improved|reduced|increased|saved|won|finished|completed)\b/.test(prompt)
      ? " Add one result, with a number if you honestly have one."
      : "";
  return {
    text: `${length}${example} ${INTERVIEW_TIPS[(asked - 1) % INTERVIEW_TIPS.length]}\n\nNext one:\n\n**${INTERVIEW_QUESTIONS[
      asked % INTERVIEW_QUESTIONS.length
    ]
      .replace("{career}", withArticle(context.targetCareer))
      .replace("{skill}", context.skills?.[0] ?? "your main subject")}**`,
    topic: "interview",
  };
}

function coursesReply(context: ChatContext, skill: string): Reply {
  const courses = context.courses?.[skill] ?? [];
  if (!courses.length)
    return {
      text: `I don't have a course listed for ${skill} right now. Look at your Learning Roadmap; it links free courses for your biggest gaps.`,
      topic: "learn",
    };
  return {
    text: `For **${skill}** I'd start here, all free to study:\n\n${courses
      .map((course) => `- **${course.title}** (${course.provider})`)
      .join("\n")}\n\nYou'll find the links in your Learning Roadmap. Want a project idea to practise it?`,
    topic: "learn",
    offer: "project",
  };
}

function skillReply(context: ChatContext, skill: string): Reply {
  const has = context.skills?.some((item) => item.toLowerCase() === skill.toLowerCase());
  const needed = context.skillGaps?.some((gap) => gap.skill === skill);
  const hiring = context.hiring?.skills.find((item) => item.skill === skill);
  const strength = context.strengths?.find((item) => item.skill === skill && item.percent != null);
  const meaning = meaningOf(skill);
  const level = strength
    ? ` at **${Math.round(strength.percent ?? 0)}%**${strength.evidence.length ? ` (${strength.evidence.join(", ").toLowerCase()})` : ""}`
    : "";
  return {
    text: `${meaning ? `${explain([skill])}\n\nIt` : `**${skill}**`} ${has ? `is already in your profile${level}` : "isn't in your profile yet"}${needed ? `, and ${context.targetCareer} needs it` : ""}.${hiring ? ` GLIDE lists it in ${hiring.careerCount} careers, where hiring is ${signed(hiring.changePercent)} on last year.` : ""}\n\nWant free courses for it?`,
    topic: "learn",
    offer: "learn",
  };
}

function answerTopic(topic: Topic, context: ChatContext, history: CopilotMessage[], question = ""): Reply {
  const data = (prompt: string) =>
    buildCopilotResponse(prompt, context.careerDomain, context.targetCareer, context);
  const firstGap = validGaps(context.skillGaps)[0]?.skill;
  switch (topic) {
    case "readiness":
      return readinessReply(context);
    case "market":
      return marketReply(context);
    case "interview":
      return interviewReply(context, history);
    case "strengths":
      return strengthsReply(context);
    case "careers":
      return careersReply(context);
    case "score_method":
      return scoreMethodReply(context);
    case "study_plan":
      return studyPlanReply(context, question);
    case "job_search":
      // "Yes" to "want help writing the message?" asks for the message itself.
      return jobSearchReply(context, question || "message");
    case "placement_prep":
      return placementReply(context);
    case "soft_skills":
      return softSkillsReply(question);
    case "higher_studies":
      return higherStudiesReply(context);
    case "privacy":
      return privacyReply();
    case "help":
      return helpReply();
    case "salary":
      return {
        text: `I don't have trustworthy salary figures, so I won't guess. Your college's placement cell can tell you what recent graduates were offered.${/negotiat/.test(question) ? " When you get an offer, thank them, ask for a day to think, and compare the fixed pay, not only the total. If you ask for more, give one reason, such as a skill they need." : ""} Want to know how hiring is changing in your field instead?`,
        topic,
        offer: "market",
      };
    case "gaps":
      return {
        text: `${data("skill gap")}\n\nShall I tell you which one to start with?`,
        topic,
        offer: "learn",
        link: { label: "Open Skill Matrix", to: "/skills" },
      };
    case "project":
      return { text: data("project"), topic };
    case "certifications": {
      const best = (context.certifications ?? []).slice(0, 3);
      return best.length
        ? {
            text: `These fit you best right now:\n\n${best
              .map((item) => `- **${item.name}** (${item.provider}), ${Math.round(item.fit)}% fit`)
              .join(
                "\n",
              )}\n\nA certificate supports a project; it doesn't replace one. Want a project idea too?`,
            topic,
            offer: "project",
            link: { label: "Open Certifications", to: "/certifications" },
          }
        : { text: "I have no certifications listed for your career yet.", topic };
    }
    case "resume":
      return {
        text: `Three things make the biggest difference:\n\n1. Start each point with what *you* did: built, tested, designed.\n2. Add one number or result where you honestly can.\n3. Use the exact skill names ${context.targetCareer} jobs use${firstGap ? `, but leave out ${firstGap} until you can show it` : ""}.\n\nGLIDE can build a clean version from your profile in Resume Intelligence. Want to practise talking about it?`,
        topic,
        offer: "interview",
        link: { label: "Open Resume Intelligence", to: "/resume" },
      };
    case "portfolio":
      return {
        text: "A strong portfolio needs only two or three projects. For each one, say what problem you solved, what you did yourself, and what came out of it. Yours is private until you publish it in My Portfolio. Want an idea for your next project?",
        topic,
        offer: "project",
        link: { label: "Open Portfolio Studio", to: "/portfolio" },
      };
    case "simulator":
      return {
        text: "Try the Career Simulator: add a skill or an internship, and it shows how your readiness would change and how many hours a week the learning needs. Want me to suggest a skill to test there?",
        topic,
        offer: "learn",
        link: { label: "Open Career Simulator", to: "/simulator" },
      };
    default:
      return {
        text: `${data("what should i learn next")}${firstGap ? `\n\nShall I list free courses for ${firstGap}?` : ""}`,
        topic: "learn",
        offer: "learn",
        link: { label: "Open Learning Roadmap", to: "/roadmap" },
      };
  }
}

/** Careers named in the question, in the order they are written. */
function findCareers(prompt: string, context: ChatContext) {
  let text = ` ${prompt} `;
  const found: Array<[number, NonNullable<ChatContext["careers"]>[number]]> = [];
  for (const career of [...(context.careers ?? [])].sort((a, b) => b.role.length - a.role.length)) {
    const name = clean(career.role);
    const match = [name, `${name}s`, name.replace(/engineer$/, "engineering")]
      .map((phrase) => ` ${phrase} `)
      .find((phrase) => text.includes(phrase));
    if (!match) continue;
    found.push([text.indexOf(match), career]);
    text = text.replace(match, ` ${"_".repeat(match.length - 2)} `);
  }
  return found.sort((a, b) => a[0] - b[0]).map(([, career]) => career);
}

function findSkill(prompt: string, context: ChatContext): string | undefined {
  const known = [
    ...(context.skills ?? []),
    ...(context.skillGaps ?? []).map((gap) => gap.skill),
    ...(context.hiring?.skills ?? []).map((item) => item.skill),
    ...Object.keys(context.courses ?? {}),
  ];
  return [...new Set(known)]
    .sort((a, b) => b.length - a.length)
    .find((skill) => ` ${prompt} `.includes(` ${clean(skill)} `));
}

/** Two questions in one message, such as "how ready am I and what should I learn?". */
function twoQuestions(prompt: string): string[] {
  const parts = prompt
    .split(
      /[?!]\s+|\.\s+|,?\s+(?:and|also)\s+(?=what|which|how|where|suggest|show|tell|give|should|is|are|do|can)/i,
    )
    .map((part) => part.trim())
    .filter((part) => part.split(/\s+/).length >= 3);
  if (parts.length !== 2) return [];
  const [first, second] = parts.map((part) => guessTopic(clean(part))[0]);
  return first.confidence > SURE && second.confidence > SURE && first.intent !== second.intent ? parts : [];
}

export function chatReply(prompt: string, context: ChatContext, history: CopilotMessage[] = []): Reply {
  const interviewing =
    [...history].reverse().find((item) => item.role === "assistant")?.topic === "interview";
  const parts = interviewing ? [] : twoQuestions(prompt);
  if (parts.length) {
    const [first, second] = parts.map((part) => oneReply(part, context, history));
    return { ...second, text: `${first.text}\n\n—\n\n${second.text}` };
  }
  return oneReply(prompt, context, history);
}

function oneReply(prompt: string, context: ChatContext, history: CopilotMessage[]): Reply {
  const text = clean(prompt);
  const last = [...history].reverse().find((message) => message.role === "assistant");
  const turn = history.filter((message) => message.role === "assistant").length;

  // Someone in distress is answered before anything else, also in the middle of an interview.
  if (CRISIS.test(text)) return { text: CRISIS_REPLY };
  const stops = /^(stop|enough|quit|exit|no|done)\b/.test(text);
  // A question that ends the interview is answered; anything longer is an answer to the interviewer.
  const asksSomething =
    /\?\s*$/.test(prompt) && (definitionTerms(prompt).length > 0 || guessTopic(text)[0].confidence > SURE);
  if (last?.topic === "interview" && !asksSomething && (stops || text.split(" ").length > 3))
    return interviewFollowUp(text, context, history);

  if (
    /^(yes|yeah|yep|yup|sure|ok|okay|haan|ha|please|go on|go ahead|lets do it|do it|why not)\b/.test(text) &&
    text.split(" ").length <= 5
  ) {
    const topic = last?.offer as Topic | undefined;
    // After "what to learn", yes means the courses for that skill.
    const skill = last
      ? (findSkill(clean(last.content), context) ?? validGaps(context.skillGaps)[0]?.skill)
      : undefined;
    if (topic === "learn" && last?.topic === "learn" && skill) return coursesReply(context, skill);
    if (topic) return answerTopic(topic, context, history);
    return {
      text: "Great! What would you like to do: check your progress, plan what to learn, or practise an interview?",
    };
  }
  if (/^(no|nope|nah|not now|later|nahi|beda)\b/.test(text) && text.split(" ").length <= 5)
    return {
      text: pick(
        [
          "No problem. What would you like to talk about instead?",
          "Sure, we can leave that. What's on your mind?",
        ],
        turn,
      ),
    };

  const casual = smallTalk(text, context, turn);
  if (casual) return casual;

  const skill = findSkill(text, context);
  if (
    /^(tell me more|more|explain|why|how|how so|what do you mean|another|and then|what else|details)\b/.test(
      text,
    ) &&
    text.split(" ").length <= 6 &&
    !skill &&
    last?.topic
  ) {
    const next: Partial<Record<Topic, Topic>> = {
      readiness: "gaps",
      gaps: "learn",
      market: "certifications",
      learn: "gaps",
      motivation: "learn",
      certifications: "project",
      resume: "portfolio",
      portfolio: "resume",
      project: "certifications",
    };
    const topic = /^another/.test(text) ? (last.topic as Topic) : (next[last.topic as Topic] ?? "learn");
    return answerTopic(topic, context, history);
  }

  const terms = definitionTerms(prompt);
  if (terms.length === 1 && context.skills !== undefined && skill === terms[0])
    return skillReply(context, skill);
  if (terms.length)
    return {
      text: `${explain(terms)}${terms.length > 1 ? "" : "\n\nWant to know what else you should learn for your target career?"}`,
      topic: "learn",
      offer: terms.length > 1 ? undefined : "gaps",
    };

  const careers = findCareers(text, context);
  if (
    careers.length > 1 ||
    (careers.length === 1 &&
      !/\b(hiring|demand|market|salary|pay|earn|package|interview|resume|certif\w*|project|plan)\b/.test(
        text,
      ))
  )
    return careerReply(context, careers.slice(0, 2));

  if (/^what (if|happens if|would happen if)\b/.test(text)) return answerTopic("simulator", context, history);
  const ranked = rankTopics(text);
  const guess = ranked[0].score > LIKELY && ranked[0].topic !== "off_topic" ? ranked[0].topic : undefined;
  // Naming a skill asks about that skill, not for general advice.
  if (skill && /\b(course|learn|study|tutorial|resource|start|begin)/.test(text) && !/\bwhat if\b/.test(text))
    return coursesReply(context, skill);
  // A short question that names a skill is about that skill, unless it asks for something else.
  const elsewhere: Array<Topic | undefined> = [
    "project",
    "certifications",
    "interview",
    "job_search",
    "salary",
  ];
  if (skill && !/\b(what if|plan)\b/.test(text) && text.split(" ").length <= 7 && !elsewhere.includes(guess))
    return skillReply(context, skill);
  if (skill && !guess) return skillReply(context, skill);
  if (
    /\b(weather|cricket|ipl|movie|film|song|music|food|football|news|politic)/.test(text) &&
    !/\b(career|job|course|skill|technolog|science|work)/.test(text)
  )
    return {
      text: "I'd love to chat about that, but I only know your GLIDE data, so I'd be guessing. What I can do is help you take a break properly: when did you last step away from the screen? 🙂",
    };
  if (guess) return answerTopic(guess, context, history, text);

  const suggestions = ranked.flatMap(({ topic }) => (topic === "off_topic" ? [] : (SUGGESTED[topic] ?? [])));
  if (ranked[0].topic !== "off_topic" && ranked[0].score > MAYBE)
    return {
      text: "I'm not sure I understood that. Did you mean one of these?",
      suggestions: suggestions.slice(0, 3),
    };
  return {
    text: pick(
      [
        "I'm not sure about that one, and I'd rather not make something up. I do know your skills, your gaps and hiring in your field. Want to start with how you're doing?",
        "That's outside what I know. But tell me what's behind the question; maybe I can help with the career side. Shall I show where you stand right now?",
      ],
      turn,
    ),
    offer: "readiness",
    suggestions: ["How ready am I?", "What should I learn next?", "What can you do?"],
  };
}

/** True when the answer needs none of the person's GLIDE data, so it can come at once. */
export function isSmallTalk(prompt: string): boolean {
  const text = clean(prompt);
  return CRISIS.test(text) || smallTalk(text, { targetCareer: "", careerDomain: "" }, 0) !== null;
}

export async function replyTo(
  prompt: string,
  context: ChatContext,
  history: CopilotMessage[],
): Promise<CopilotMessage> {
  const reply = chatReply(prompt, context, history);
  // A short pause reads more naturally than an instant answer.
  await new Promise((resolve) => setTimeout(resolve, 450));
  return {
    id: generateId(),
    role: "assistant",
    content: reply.text,
    timestamp: Date.now(),
    topic: reply.topic,
    offer: reply.offer,
    link: reply.link,
    suggestions: reply.suggestions,
  };
}
