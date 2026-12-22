import {
  buildCopilotResponse,
  detectCopilotIntent,
  generateId,
  type CopilotContext,
  type CopilotMessage,
} from "./copilot.ts";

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
  | "simulator";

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
}

interface Reply {
  text: string;
  /** What this reply was about, so that "why?" and "tell me more" make sense. */
  topic?: Topic;
  /** What "yes" means after this reply. */
  offer?: Topic;
}

const INTERVIEW_QUESTIONS = [
  "Tell me about yourself in under a minute.",
  "Tell me about a project you are proud of. What was your own part in it?",
  "Describe a problem you got stuck on and how you got past it.",
  "Why do you want to work as {career}?",
  "How would you explain {skill} to someone outside your field?",
  "What would you like to be better at, and what are you doing about it?",
];
const INTERVIEW_TIPS = [
  "Good interviewers listen for a clear start and end, so keep it to present, past, future.",
  "Name what *you* did, not only what the team did, and give one result you can measure.",
  "Use situation, action, result. The action should take most of your time.",
  "Link your reason to something real you have built or studied.",
  "A short everyday example works better than a definition.",
  "Choose something true, then show the step you have already taken.",
];

const pick = (options: string[], turn: number) => options[turn % options.length];
const signed = (value: number) => `${value > 0 ? "+" : ""}${Number(value.toFixed(1))}%`;
const clean = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}+#./\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const CRISIS = /\b(kill myself|suicid|end my life|want to die|dont want to live|self harm|hurt myself)/;
const CRISIS_REPLY =
  "I'm really sorry you're feeling this much pain. Please talk to someone now. In India, Tele-MANAS is free, day and night: call **14416**. If you're in danger, call **112**. If you can, also tell someone near you. Career questions can wait.";

function smallTalk(prompt: string, context: ChatContext, turn: number): Reply | null {
  const name = context.firstName ? `, ${context.firstName}` : "";
  const hello = context.firstName ? ` ${context.firstName}` : "";
  if (/\b(stress|stressed|anxious|anxiety|overwhelm|depress|worried|scared|nervous|burn ?out)/.test(prompt))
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
  if (/\b(sad|lonely|give up|useless|failure|failed|rejected|demotivat|hopeless|low today)/.test(prompt))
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
    /\b(are you (a |an )?(real|human|robot|bot|ai|chatgpt|person)|who are you|what are you|your name)\b/.test(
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
  if (
    /\b(weather|cricket|ipl|movie|film|song|music|food|football|news|politic)/.test(prompt) &&
    !/\b(career|job|course|skill|technolog|science|work)/.test(prompt)
  )
    return {
      text: "I'd love to chat about that, but I only know your GLIDE data, so I'd be guessing. What I can do is help you take a break properly: when did you last step away from the screen? 🙂",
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
  return {
    text: `You're at **${Math.round(context.readiness.score)}%** for ${context.targetCareer}. Your strongest part is **${best.label}** (${Math.round(best.score)}%), and **${lowest.label}** (${Math.round(lowest.score)}%) holds you back most.${levels}\n\nIt's an estimate from your profile, not a promise about jobs. Want to see which skill to work on first?`,
    topic: "readiness",
    offer: "learn",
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
  };
}

function interviewReply(context: ChatContext, history: CopilotMessage[]): Reply {
  const asked = history.filter((message) => message.topic === "interview").length;
  const index = asked % INTERVIEW_QUESTIONS.length;
  const question = INTERVIEW_QUESTIONS[index]
    .replace("{career}", `a ${context.targetCareer}`)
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
  const example = /\b(i|my)\b/.test(prompt) ? "" : ' Say "I" more, so your own part is clear.';
  return {
    text: `${length}${example} ${INTERVIEW_TIPS[(asked - 1) % INTERVIEW_TIPS.length]}\n\nNext one:\n\n**${INTERVIEW_QUESTIONS[
      asked % INTERVIEW_QUESTIONS.length
    ]
      .replace("{career}", `a ${context.targetCareer}`)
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
  return {
    text: `**${skill}** ${has ? "is already in your profile" : "isn't in your profile yet"}${needed ? `, and ${context.targetCareer} needs it` : ""}.${hiring ? ` GLIDE lists it in ${hiring.careerCount} careers, where hiring is ${signed(hiring.changePercent)} on last year.` : ""}\n\nWant free courses for it?`,
    topic: "learn",
    offer: "learn",
  };
}

function answerTopic(topic: Topic, context: ChatContext, history: CopilotMessage[]): Reply {
  const data = (prompt: string) =>
    buildCopilotResponse(prompt, context.careerDomain, context.targetCareer, context);
  const firstGap = context.skillGaps?.[0]?.skill;
  switch (topic) {
    case "readiness":
      return readinessReply(context);
    case "market":
      return marketReply(context);
    case "interview":
      return interviewReply(context, history);
    case "gaps":
      return {
        text: `${data("skill gap")}\n\nShall I tell you which one to start with?`,
        topic,
        offer: "learn",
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
          }
        : { text: "I have no certifications listed for your career yet.", topic };
    }
    case "resume":
      return {
        text: `Three things make the biggest difference:\n\n1. Start each point with what *you* did: built, tested, designed.\n2. Add one number or result where you honestly can.\n3. Use the exact skill names ${context.targetCareer} jobs use${firstGap ? `, but leave out ${firstGap} until you can show it` : ""}.\n\nGLIDE can build a clean version from your profile in Resume Intelligence. Want to practise talking about it?`,
        topic,
        offer: "interview",
      };
    case "portfolio":
      return {
        text: "A strong portfolio needs only two or three projects. For each one, say what problem you solved, what you did yourself, and what came out of it. Yours is private until you publish it in My Portfolio. Want an idea for your next project?",
        topic,
        offer: "project",
      };
    case "simulator":
      return {
        text: "Try the Career Simulator: add a skill or an internship, and it shows how your readiness would change and how many hours a week the learning needs. Want me to suggest a skill to test there?",
        topic,
        offer: "learn",
      };
    default:
      return {
        text: `${data("what should i learn next")}${firstGap ? `\n\nShall I list free courses for ${firstGap}?` : ""}`,
        topic: "learn",
        offer: "learn",
      };
  }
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

export function chatReply(prompt: string, context: ChatContext, history: CopilotMessage[] = []): Reply {
  const text = clean(prompt);
  const last = [...history].reverse().find((message) => message.role === "assistant");
  const turn = history.filter((message) => message.role === "assistant").length;

  // Someone in distress is answered before anything else, also in the middle of an interview.
  if (CRISIS.test(text)) return { text: CRISIS_REPLY };
  const stops = /^(stop|enough|quit|exit|no|done)\b/.test(text);
  if (last?.topic === "interview" && (stops || text.split(" ").length > 3))
    return interviewFollowUp(text, context, history);

  if (
    /^(yes|yeah|yep|yup|sure|ok|okay|haan|ha|please|go on|go ahead|lets do it|do it|why not)\b/.test(text) &&
    text.split(" ").length <= 5
  ) {
    const topic = last?.offer as Topic | undefined;
    // After "what to learn", yes means the courses for that skill.
    const skill = last
      ? (findSkill(clean(last.content), context) ?? context.skillGaps?.[0]?.skill)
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

  if (/\b(interview|mock)\b/.test(text)) return answerTopic("interview", context, history);
  if (
    /\b(readiness|my score|how am i doing|my progress|(am i|i am) ready|how ready|good enough|improve my score)\b/.test(
      text,
    )
  )
    return answerTopic("readiness", context, history);
  if (/\b(salary|package|ctc|lpa|pay|how much (will|can) i earn)\b/.test(text))
    return {
      text: "I don't have trustworthy salary figures, so I won't guess. Your college's placement cell can tell you what recent graduates were offered. Want to know how hiring is changing in your field instead?",
      offer: "market",
    };
  if (/\b(market|hiring|demand|jobs?|vacanc|opening|scope|future)\b/.test(text))
    return answerTopic("market", context, history);
  if (skill && /\b(course|learn|study|tutorial|resource|start|begin)/.test(text))
    return coursesReply(context, skill);
  if (/\b(certif)/.test(text)) return answerTopic("certifications", context, history);
  if (/\b(resume|cv)\b/.test(text)) return answerTopic("resume", context, history);
  if (/\bportfolio\b/.test(text)) return answerTopic("portfolio", context, history);
  if (/\b(simulat|what if)\b/.test(text)) return answerTopic("simulator", context, history);
  if (/\bintern(ship)?s?\b/.test(text))
    return {
      text: `Good thinking; related work raises your readiness for ${context.targetCareer} directly. Start with your placement cell, your teachers' contacts and small companies nearby. Keep one project ready to show. Shall we practise a question they may ask?`,
      offer: "interview",
    };

  switch (detectCopilotIntent(prompt)) {
    case "skill_gaps":
      return answerTopic("gaps", context, history);
    case "learning_next":
    case "next_move":
      return answerTopic("learn", context, history);
    case "project":
      return answerTopic("project", context, history);
    case "career_context":
      return {
        text: buildCopilotResponse(prompt, context.careerDomain, context.targetCareer, context),
        offer: "readiness",
      };
    case "general_help":
      return {
        text: "Lots of things! Ask me how ready you are, what to learn next, how hiring looks in your city, or which certificates fit. I can also run a mock interview, or we can just talk. What sounds good?",
      };
  }
  if (skill) return skillReply(context, skill);
  if (text.split(" ").length <= 2)
    return {
      text: 'Tell me a little more? For example, "how ready am I" or "help me practise an interview".',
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
  };
}
