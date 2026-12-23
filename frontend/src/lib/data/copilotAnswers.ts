import { validGaps } from "./copilot.ts";
import type { ChatContext, Reply } from "./copilotChat.ts";

/** Longer career answers for the individual Copilot. Figures come only from the person's own data. */

export const withArticle = (name: string) => `${/^[aeiou]/i.test(name) ? "an" : "a"} ${name}`;
const list = (items: string[]) => items.map((item) => `- ${item}`).join("\n");
const words = (items: string[]) =>
  items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
const bold = (items: string[]) => words(items.map((item) => `**${item}**`));

/** What to do about each part of the readiness score. */
const PART_ADVICE: Array<[RegExp, string]> = [
  [/coverage/i, "add the missing required skills, one at a time"],
  [/proficiency/i, "raise the level of skills you already have by using them in a project"],
  [/education/i, "add your degree and field of study in Settings if they are missing"],
  [/experience/i, "do an internship or a real project for someone, and record it"],
  [/evidence/i, "upload an up-to-date resume and publish your projects"],
];

export const adviceFor = (label: string) => PART_ADVICE.find(([pattern]) => pattern.test(label))?.[1];

export function strengthsReply(context: ChatContext): Reply {
  const skills = context.skills ?? [];
  if (!skills.length)
    return {
      text: "You have no skills in your profile yet. Upload a resume or add skills in the Skill Matrix, and I can tell you where you're strong.",
      link: { label: "Open Skill Matrix", to: "/skills" },
    };
  const measured = (context.strengths ?? []).filter((item) => item.percent != null).slice(0, 5);
  if (!measured.length)
    return {
      text: `You have **${skills.length} skills**: ${words(skills.slice(0, 8))}${skills.length > 8 ? " and more" : ""}. Set a level for each one, and I can tell you which are strongest.`,
      topic: "strengths",
      offer: "gaps",
      link: { label: "Set your levels", to: "/skills" },
    };
  const proven = measured.filter((item) => item.evidence.some((note) => /project|work/i.test(note)));
  return {
    text: `You have **${skills.length} skills**. The strongest are:\n\n${list(
      measured.map(
        (item) =>
          `**${item.skill}** ${Math.round(item.percent ?? 0)}%${item.evidence.length ? ` (${item.evidence.join(", ").toLowerCase()})` : ""}`,
      ),
    )}\n\n${
      proven.length
        ? `In an interview, lead with ${bold(proven.slice(0, 2).map((item) => item.skill))}, because you have real work to show for ${proven.length > 1 ? "them" : "it"}.`
        : "None of these has a published project behind it yet. One project would make them much more convincing."
    } Want to see your gaps too?`,
    topic: "strengths",
    offer: "gaps",
    link: { label: "Open Skill Matrix", to: "/skills" },
  };
}

export function careersReply(context: ChatContext): Reply {
  const careers = context.careers ?? [];
  if (!careers.length)
    return {
      text: "I can't see your career matches right now. Open Career Explorer once, then ask me again.",
      link: { label: "Open Career Explorer", to: "/career" },
    };
  const target = careers.find((item) => item.role === context.targetCareer);
  const best = careers.filter((item) => item.role !== context.targetCareer && item.match >= 40).slice(0, 3);
  return {
    text: `${target ? `Your target, **${target.role}**, is a **${Math.round(target.match)}%** match. ` : ""}${best.length ? "These also fit your profile:\n\n" : "No other career is close to your profile yet, so adding skills and interests will help."}${list(
      best.map(
        (item) =>
          `**${item.role}** ${Math.round(item.match)}%${item.missing.length ? `, still needs ${words(item.missing.slice(0, 2))}` : ", no required skill missing"}`,
      ),
    )}\n\nA match says your skills fit; only you know if you'd enjoy the work. Ask "tell me about ${best[0]?.role ?? context.targetCareer}" to hear more, or name two careers and I'll compare them.`,
    topic: "careers",
    offer: "readiness",
    link: { label: "Open Career Explorer", to: "/career" },
  };
}

type CareerFit = NonNullable<ChatContext["careers"]>[number];

export function careerReply(context: ChatContext, careers: CareerFit[]): Reply {
  const link = { label: "Open Career Explorer", to: "/career" };
  if (careers.length > 1) {
    const [first, second] = careers;
    const describe = (item: CareerFit) =>
      `**${item.role}** (${Math.round(item.match)}% match)\n${item.description ?? "No description is recorded."}\nYou have: ${words(item.matched.slice(0, 4)) || "none of its skills yet"}. Missing: ${words(item.missing.slice(0, 4)) || "nothing required"}.`;
    const gap = Math.abs(first.match - second.match);
    const better = first.match >= second.match ? first : second;
    return {
      text: `${describe(first)}\n\n${describe(second)}\n\n${gap < 3 ? "They fit you about equally, so choose the work you'd enjoy more." : `**${better.role}** is closer to your profile today.`}`,
      topic: "careers",
      offer: "readiness",
      link,
    };
  }
  const [career] = careers;
  const isTarget = career.role === context.targetCareer;
  return {
    text: `**${career.role}**: ${career.description ?? "no description is recorded."}\n\nYour match is **${Math.round(career.match)}%**${isTarget ? ", and it's your current target" : ""}. ${
      career.matched.length
        ? `You already have ${words(career.matched.slice(0, 5))}.`
        : "None of its listed skills is in your profile yet."
    }${
      career.missing.length
        ? `\n\nTo get there:\n1. Learn ${bold(career.missing.slice(0, 3))}.\n2. Build one project that uses ${career.missing.length > 1 ? "them" : "it"}.\n3. Apply for internships with that project ready to show.`
        : "\n\nYou have every required skill, so projects and practice interviews matter most now."
    }${isTarget ? "" : "\n\nIf this interests you more, you can change your target career in Settings."}`,
    topic: "careers",
    offer: isTarget ? "readiness" : "careers",
    link,
  };
}

export function scoreMethodReply(context: ChatContext): Reply {
  return {
    text: `Readiness is a weighted sum of five parts:\n\n${list([
      "Required skills you have: **45%**",
      "Your level in them: **20%**",
      "How well your education fits: **15%**",
      "How well your experience fits: **15%**",
      "Evidence such as a resume and projects: **5%**",
    ])}\n\nThe percentage next to a skill starts from the level you chose (Beginner 25, Intermediate 60, Advanced 90, Expert 100). Published projects, resume mentions, work and certificates move it up, at most halfway to the next level.\n\nThese are fixed rules, so the same profile always gets the same score. It's an estimate, not a promise of a job.${context.readiness ? " Shall I show your own numbers?" : ""}`,
    topic: "score_method",
    offer: "readiness",
    link: { label: "Open Readiness Score", to: "/readiness" },
  };
}

/** Weeks asked for, such as "3 months" or "30 days"; four when none is given. */
function weeksIn(question: string): number {
  const found = /(\d+)\s*(day|week|month)/.exec(question);
  if (!found) return /\bmonths?\b/.test(question) || !/\bweek\b/.test(question) ? 4 : 1;
  const amount = Number(found[1]);
  const weeks = found[2] === "day" ? amount / 7 : found[2] === "month" ? amount * 4 : amount;
  return Math.min(12, Math.max(1, Math.round(weeks)));
}

export function studyPlanReply(context: ChatContext, question: string): Reply {
  const gaps = validGaps(context.skillGaps);
  const skills = (gaps.length ? gaps.map((gap) => gap.skill) : (context.skills ?? [])).slice(0, 3);
  if (!skills.length)
    return {
      text: "I need your target career and a few skills before I can plan. Add them in Settings and the Skill Matrix, then ask me again.",
      link: { label: "Open Skill Matrix", to: "/skills" },
    };
  const weeks = weeksIn(question);
  const course = (skill: string) => {
    const [first] = context.courses?.[skill] ?? [];
    return first ? ` with "${first.title}" (${first.provider}, free)` : "";
  };
  if (weeks === 1)
    return {
      text: `One week, one skill: **${skills[0]}**.\n\n${list([
        `Days 1 to 3: learn the basics${course(skills[0])}`,
        "Days 4 and 5: do small exercises without looking at the answers",
        "Day 6: build something tiny with it",
        "Day 7: write three lines about what you made, then rest",
      ])}\n\nKeep it to 60 to 90 minutes a day. Want a project idea for day 6?`,
      topic: "study_plan",
      offer: "project",
      link: { label: "Open Learning Roadmap", to: "/roadmap" },
    };
  // The last quarter is for showing the work; the weeks before it are shared between the skills.
  const showing = Math.max(1, Math.round(weeks / 4));
  const learning = weeks - showing;
  const chosen = skills.slice(0, Math.min(skills.length, learning));
  let start = 1;
  const steps = chosen.map((skill, index) => {
    const length = Math.floor(learning / chosen.length) + (index < learning % chosen.length ? 1 : 0);
    const label = length > 1 ? `Weeks ${start} to ${start + length - 1}` : `Week ${start}`;
    start += length;
    return `**${label}:** ${skill}${course(skill)}, then one small exercise that uses it`;
  });
  steps.push(
    `**${showing > 1 ? `Weeks ${start} to ${weeks}` : `Week ${start}`}:** one project that combines ${words(chosen)}, add it to your portfolio, and do two mock interviews`,
  );
  return {
    text: `Here's a ${weeks}-week plan for ${context.targetCareer}, starting with your most important gaps:\n\n${list(steps)}\n\nAim for five days a week, about an hour a day, and keep one day free. During exams, halve it instead of stopping. Want a project idea for the last part?`,
    topic: "study_plan",
    offer: "project",
    link: { label: "Open Learning Roadmap", to: "/roadmap" },
  };
}

export function jobSearchReply(context: ChatContext, question: string): Reply {
  const [skill = "your strongest skill"] = (context.strengths ?? []).map((item) => item.skill);
  if (/\b(email|mail|message|write|linkedin|recruiter|hr)\b/.test(question))
    return {
      text: `Keep it to five lines. For example:\n\nSubject: ${context.targetCareer} internship, final-year student\n\nDear [name],\nI'm a student preparing for ${context.targetCareer} work. I recently built [project], where I used ${skill} to [result]. I'd like to help your team with [something they do]. May I send my resume, or talk for ten minutes this week?\nThank you, ${context.firstName ?? "[your name]"}\n\nChange the brackets for each company; a copied message is easy to spot. If nobody replies in a week, write once more. Shall we practise a question they may ask?`,
      topic: "job_search",
      offer: "interview",
    };
  return {
    text: `Try these in order; the first ones work best for students:\n\n1. **Placement cell and teachers.** Ask who hired last year's students for ${context.targetCareer} or similar work.\n2. **Seniors and alumni.** Ask for advice first, not a job.\n3. **Small companies nearby.** They answer more often. Write to a person, not only a form.\n4. **Job sites and company career pages.** Apply within the first few days.\n\nSend five good applications a week, each with one project that fits. No experience yet? A project for a real person or club counts as something to talk about. Want help writing the message?`,
    topic: "job_search",
    offer: "job_search",
  };
}

export function placementReply(context: ChatContext): Reply {
  const technical = validGaps(context.skillGaps)
    .slice(0, 2)
    .map((gap) => gap.skill);
  return {
    text: `Campus placements usually have four rounds:\n\n${list([
      "**Aptitude:** 20 to 30 minutes a day on percentages, ratios, time and work, series and reading. Time yourself.",
      `**Technical:** know every line of your resume, and revise your core subjects${technical.length ? `, especially ${words(technical)}` : ""}. For software roles, practise coding a little every day.`,
      "**Group discussion:** speak early, give one clear reason, and invite someone quiet to speak.",
      "**HR:** prepare your introduction, one project story and why you want that company.",
    ])}\n\nRounds differ by company, so check with your placement cell. Shall we start with a mock interview?`,
    topic: "placement_prep",
    offer: "interview",
  };
}

export function softSkillsReply(question: string): Reply {
  if (/\b(present|presentation|viva|examiner|seminar)/.test(question))
    return {
      text: `For a presentation or viva:\n\n${list([
        "Open with the problem in one sentence, then show what you built.",
        "Give one example instead of listing every feature.",
        "Know why you chose each main tool, and one thing you would do differently.",
        "If you don't know, say \"I haven't tested that, but I would check it by…\". Honest answers score better than guesses.",
        "Practise aloud twice with a timer.",
      ])}\n\nWant me to ask you a few questions now?`,
      topic: "soft_skills",
      offer: "interview",
    };
  if (/\b(team|lead|leader)/.test(question))
    return {
      text: "In a team, three habits stand out: say what you'll do and by when, tell people early when you're stuck, and give credit by name. To grow as a leader, run something small first, such as one meeting or one part of a project. Keep a real example, because interviewers ask for one. Shall we practise telling it?",
      topic: "soft_skills",
      offer: "interview",
    };
  return {
    text: `Speaking gets easier with practice, not talent. Try this for two weeks:\n\n${list([
      "Speak aloud for two minutes a day about anything you did. Record it and listen once.",
      "Read one short article aloud, then say it again in your own words.",
      "Ask one question in class or in a meeting each week.",
      "Slow down. A pause sounds confident, not nervous.",
    ])}\n\nSimple, correct English is enough; nobody needs big words. Want to practise with me? I'll ask one interview question at a time.`,
    topic: "soft_skills",
    offer: "interview",
  };
}

export function higherStudiesReply(context: ChatContext): Reply {
  return {
    text: `Neither is right for everyone. A simple way to decide:\n\n${list([
      "**Further study** makes sense if the role you want asks for it (research, teaching, some specialist jobs), or you want to change field.",
      "**A job first** makes sense if you want experience or income now, or you aren't sure what to specialise in. Many MBA courses value work experience.",
      "**Before you pay,** compare the full cost with what past students did afterwards, and talk to two of them.",
    ])}\n\nFor ${context.targetCareer}, look at five job adverts you like and count how many ask for a higher degree. That tells you more than general advice. Want to see how hiring looks in your field?`,
    topic: "higher_studies",
    offer: "market",
  };
}

export function privacyReply(): Reply {
  return {
    text: "Your profile and resume belong to your own account. Other users and organisations can't open them, and college accounts only see group results that the college uploads itself. Your portfolio is private until you publish it. This chat is saved only in this browser, and you can clear it with the bin icon above. Nothing here is sent to an outside AI service.",
    topic: "privacy",
    link: { label: "Open Settings", to: "/settings" },
  };
}

export function helpReply(): Reply {
  return {
    text: `I know your GLIDE profile, so ask me things like:\n\n${list([
      '"How ready am I?" or "What are my strengths?"',
      '"What should I learn next?" or "Make me a 4-week plan"',
      '"Which careers suit me?" or "Compare Data Analyst and Data Scientist"',
      '"What is machine learning?" for any skill in GLIDE',
      '"How is hiring in my city?"',
      '"Practise an interview" or "How do I write to a recruiter?"',
    ])}\n\nOr we can just talk. Where shall we start?`,
    topic: "help",
  };
}
