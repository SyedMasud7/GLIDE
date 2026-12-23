import type {
  InstitutionAnalytics,
  ProgrammeSummary,
  SkillSummary,
} from "../api/services/institutionService";
import type { HiringSummary } from "../../types/hiring";
import { generateId, type CopilotMessage } from "./copilot.ts";
import { OFF_TOPIC_EXAMPLES } from "./copilotExamples.ts";
import { definitionTerms, explain } from "./glossary.ts";
import { plainText, trainIntentModel } from "./intentModel.ts";
import {
  BUSINESS_EXAMPLES,
  INSTITUTION_EXAMPLES,
  ORG_OFF_TOPIC,
  type OrgTopic,
} from "./orgCopilotExamples.ts";

/**
 * The Organisation Copilot. It answers from the figures of the signed-in organisation only, and
 * says so when they are demonstration or reference data.
 */

export type OrgFocus = NonNullable<CopilotMessage["focus"]>;

export interface OrgReply {
  text: string;
  topic?: OrgTopic;
  offer?: OrgTopic;
  focus?: OrgFocus;
  link?: CopilotMessage["link"];
  suggestions?: string[];
}

interface BusinessGap {
  capability: string;
  category: string;
  currentLevel: number;
  requiredLevel: number;
  gap: number;
  severity: string;
  relatedRoles: string[];
}

export interface BusinessData {
  coveragePercent: number;
  gaps: BusinessGap[];
  capabilities: Array<{ capability: string; coveragePercent: number; gapCount: number }>;
  trend: Array<{ period: string; coveragePercent: number }>;
  roles: Array<{
    career: string;
    relevantSkills: string[];
    hiring: { category: string; changePercent: number } | null;
  }>;
  future: Array<{ skill: string; horizon: string; rationale: string; relatedRoles: string[] }>;
  market: HiringSummary | null;
  notice: string;
}

export interface OrgContext {
  name: string;
  /** Figures of the whole college. */
  institution?: InstitutionAnalytics;
  /** Figures of one programme or year. */
  loadCohort?: (focus: OrgFocus) => Promise<InstitutionAnalytics>;
  business?: BusinessData;
  /** True when a college has not entered its programmes yet. */
  needsSetup?: boolean;
}

const PORTAL = "/organisation-portal";
const LINKS = {
  overview: { label: "Open Command Center", to: PORTAL },
  talent: { label: "Open Student Skills", to: `${PORTAL}/talent` },
  roles: { label: "Open Career Outcomes", to: `${PORTAL}/demand` },
  programmes: { label: "Open Programme Readiness", to: `${PORTAL}/workforce` },
  market: { label: "Open Job Market", to: `${PORTAL}/market` },
  gaps: { label: "Open Skill Gap Radar", to: `${PORTAL}/radar` },
  future: { label: "Open Future Skills", to: `${PORTAL}/signals` },
  settings: { label: "Open Settings", to: `${PORTAL}/settings` },
} as const;
const BUSINESS_LINKS = {
  roles: { label: "Open Role Demand", to: `${PORTAL}/demand` },
  workforce: { label: "Open Workforce Insights", to: `${PORTAL}/workforce` },
  market: { label: "Open Market Intelligence", to: `${PORTAL}/market` },
  gaps: { label: "Open Talent Gap Radar", to: `${PORTAL}/radar` },
  future: { label: "Open Future Skill Signals", to: `${PORTAL}/signals` },
} as const;

const guessInstitution = trainIntentModel({
  ...INSTITUTION_EXAMPLES,
  off_topic: [...OFF_TOPIC_EXAMPLES, ...ORG_OFF_TOPIC],
});
const guessBusiness = trainIntentModel({
  ...(BUSINESS_EXAMPLES as Record<OrgTopic, readonly string[]>),
  off_topic: [...OFF_TOPIC_EXAMPLES, ...ORG_OFF_TOPIC],
});
const LIKELY = 0.3;
const MAYBE = 0.12;
const HINT = 0.25;
const HINTS: Array<[RegExp, OrgTopic]> = [
  [/\b(placements?|placed|package|salary|median|offers?|companies visited)\b/, "placements"],
  [
    /\b(compare|versus|vs|rank|best|worst|weakest|strongest|top|lowest|highest) .*\b(programmes?|departments?|branch(es)?|year)\b/,
    "ranking",
  ],
  [/\b(gaps?|missing|lacking)\b/, "gaps"],
  [/\b(train|training|workshops?|courses?|teach|bootcamp)\b/, "training"],
  [/\b(roles?|careers?|positions?)\b/, "roles"],
  [/\b(hiring|job market|forecast)\b/, "market"],
  [/\b(future|emerging|syllabus|curriculum)\b/, "future"],
  [/\b(projects?|certifi\w+)\b/, "progress"],
  [/\b(how many|number of) (students|people)\b|\bheadcount\b/, "headcount"],
  [/\b(real|demo|demonstration|trust|source)\b/, "data_source"],
  [/\b(calculat\w*|formula|severity|meaning|mean)\b/, "method"],
  [/\b(upload|import|csv|template|settings|edit)\b/, "upload"],
  [/\b(names?|roll numbers?|phone numbers?|contact|individual)\b/, "individuals"],
  [/\b(action plan|do first|next steps?|how (can|do) we (improve|increase|raise))\b/, "action_plan"],
];

const SUGGESTED: Record<OrgTopic, string> = {
  overview: "Give me a summary",
  readiness: "How ready are we?",
  ranking: "Compare all programmes",
  gaps: "What are our biggest skill gaps?",
  strengths: "What are our strongest skills?",
  training: "What training should we run?",
  roles: "Which careers fit best?",
  placements: "How are our placements?",
  market: "How is hiring in our city?",
  future: "Which skills will matter in future?",
  progress: "How many have projects and certificates?",
  headcount: "How many students do we have?",
  action_plan: "What should we do first?",
  data_source: "Is this data real?",
  method: "How is readiness calculated?",
  upload: "How do I add our own data?",
  individuals: "Can I see individual results?",
  help: "What can you do?",
};

const list = (items: string[]) => items.map((item) => `- ${item}`).join("\n");
const words = (items: string[]) =>
  items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
const count = (value: number) => value.toLocaleString("en-IN");
const percent = (value: number | null | undefined) => (value == null ? "no result" : `${Math.round(value)}%`);
const capital = (text: string) => text.replace(/^./, (letter) => letter.toUpperCase());
const signed = (value: number) => `${value > 0 ? "+" : ""}${Number(value.toFixed(1))}%`;
const ordinal = ["", "first", "second", "third", "fourth", "fifth"];
const yearName = (year: number, last: number) => (year === last ? "final year" : `${ordinal[year]} year`);

/* ---------- Reading the question ---------- */

/** Everyday names of programmes that differ from their codes. */
const PROGRAMME_WORDS: Array<[RegExp, RegExp]> = [
  [/\b(computer science|cs|comps)\b/, /^computer science and engineering$/i],
  [/\b(information science|is|information technology)\b/, /information (science|technology)/i],
  [/\b(ai (and |& )?ds|aids|data science)\b/, /artificial intelligence and data science/i],
  [/\b(ai (and |& )?ml|aiml)\b/, /artificial intelligence and machine learning/i],
  [/\b(electronics|ec)\b/, /electronics and communication/i],
  [/\b(electrical|ee)\b/, /electrical/i],
  [/\b(mechanical|mech)\b/, /mechanical/i],
  [/\bcivil\b/, /civil/i],
  [/\b(aeronautical|aero|aerospace)\b/, /aeronautical|aerospace/i],
];

type ProgrammeOption = InstitutionAnalytics["programmeOptions"][number];

export function programmesIn(question: string, options: ProgrammeOption[]): ProgrammeOption[] {
  let text = ` ${plainText(question)} `;
  const found: Array<[number, ProgrammeOption]> = [];
  const take = (at: number, length: number, option: ProgrammeOption) => {
    if (!found.some(([, known]) => known.id === option.id)) found.push([at, option]);
    text = text.slice(0, at) + "_".repeat(length) + text.slice(at + length);
  };
  // Longest first, so that "CSE (AI & ML)" is not read as "CSE" and "AI & ML".
  const names = options
    .flatMap((option) =>
      [option.name, option.code, option.code.replace(/&/g, "and")].map(
        (name) => [plainText(name), option] as const,
      ),
    )
    .sort((a, b) => b[0].length - a[0].length);
  for (const [name, option] of names) {
    // "me" and "is" are everyday words, so short codes count only in capitals.
    if (name.length < 3 && !new RegExp(`\\b${option.code}\\b`).test(question)) continue;
    const at = text.indexOf(` ${name} `);
    if (at >= 0) take(at + 1, name.length, option);
  }
  for (const [spoken, official] of PROGRAMME_WORDS) {
    const match = spoken.exec(text);
    if (!match || (match[0] === "is" && !/\bIS\b/.test(question))) continue;
    const option = options.find((item) => official.test(item.name) && !/\(/.test(item.name));
    if (option) take(match.index, match[0].length, option);
  }
  return found.sort((a, b) => a[0] - b[0]).map(([, option]) => option);
}

/** The question without programme and year names, so that only what is asked remains. */
function withoutNames(question: string, programmes: ProgrammeOption[]): string {
  let text = ` ${plainText(question)} `;
  for (const { name, code } of programmes)
    for (const phrase of [name, code, code.replace(/&/g, "and")])
      text = text.replace(` ${plainText(phrase)} `, " ");
  for (const [spoken, official] of PROGRAMME_WORDS)
    if (programmes.some((item) => official.test(item.name)) && spoken.exec(text)?.[0] !== "is")
      text = text.replace(spoken, " ");
  return text
    .replace(
      /\b(final|last|first|second|third|fourth|fifth|1st|2nd|3rd|4th|5th|[1-5]) years?\b|\byear [1-5]\b/g,
      " ",
    )
    .replace(/\s+/g, " ");
}

export function yearIn(question: string, lastYear: number): number | undefined {
  const text = plainText(question);
  if (
    /\b(final|last) years?\b(?! (result|placement|figure))|\bfinal years\b/.test(text) &&
    !/than last year|with last year|on last year/.test(text)
  )
    return lastYear;
  const found =
    /\b(first|second|third|fourth|fifth|1st|2nd|3rd|4th|5th|1|2|3|4|5)(?: |-)?years?\b|\byear (1|2|3|4|5)\b/.exec(
      text,
    );
  if (/\bfreshers?\b/.test(text)) return 1;
  if (!found) return undefined;
  const word = found[1] ?? found[2];
  const number = Number.parseInt(word, 10) || ordinal.indexOf(word);
  return number >= 1 && number <= lastYear ? number : undefined;
}

const named = <Item>(question: string, items: Item[], name: (item: Item) => string): Item | undefined => {
  const text = ` ${plainText(question)} `;
  return [...items]
    .sort((a, b) => name(b).length - name(a).length)
    .find((item) => [name(item), `${name(item)}s`].some((value) => text.includes(` ${plainText(value)} `)));
};

/* ---------- College answers ---------- */

const DEMONSTRATION =
  "\n\n*Skill results here are demonstration data, not real students. Upload your own group results in Settings to replace them.*";
const demonstration = (data: InstitutionAnalytics) =>
  data.resultSource === "demonstration" ? DEMONSTRATION : "";

function rankedProgrammes(data: InstitutionAnalytics): ProgrammeSummary[] {
  return data.programmes
    .filter((item) => item.readinessPercent != null)
    .sort((a, b) => (b.readinessPercent ?? 0) - (a.readinessPercent ?? 0));
}

const gapLine = (item: SkillSummary) =>
  `**${item.skill}**: level ${percent(item.averageLevel)}, needs ${percent(item.requiredLevel)} (${(item.severity ?? "").toLowerCase()}; ${words(item.programmes.slice(0, 3))}${item.programmes.length > 3 ? " and others" : ""})`;

const openGaps = (data: InstitutionAnalytics) =>
  data.skills
    .filter((item) => item.gap != null && item.gap > 0 && item.severity !== "Healthy")
    .sort((a, b) => (b.gap ?? 0) - (a.gap ?? 0));

function scopeName(data: InstitutionAnalytics, focus: OrgFocus): string {
  const programme = data.programmeOptions.find((item) => item.id === focus.programmeId);
  const last =
    programme?.durationYears ?? Math.max(...data.programmeOptions.map((item) => item.durationYears), 1);
  const year = focus.year ? `${yearName(focus.year, last)} ` : "";
  return programme
    ? `${year}${programme.code}`
    : focus.year
      ? `${year}students`
      : (data.shortName ?? data.name);
}

function placementsReply(data: InstitutionAnalytics, focus: OrgFocus): OrgReply {
  const { placements } = data;
  if (!placements)
    return {
      text: "No placement figures are recorded yet. Add your published totals in College Settings, and I can compare years and programmes.",
      topic: "placements",
      link: LINKS.settings,
    };
  const programme = data.programmeOptions.find((item) => item.id === focus.programmeId);
  const row = placements.programmes.find((item) => item.code === programme?.code);
  if (programme && !row)
    return {
      text: `No ${placements.academicYear} placement figures are recorded for ${programme.code}.`,
      topic: "placements",
      focus,
      link: LINKS.settings,
    };
  const change = (item: {
    placedPercent: number | null;
    previousPlacedPercent: number | null;
    previousYear: string | null;
  }) =>
    item.placedPercent != null && item.previousPlacedPercent != null
      ? `, compared with ${percent(item.previousPlacedPercent)} in ${item.previousYear}`
      : "";
  if (row)
    return {
      text: `**${row.code} placements, ${row.academicYear}:** ${row.placed} of ${row.eligible} eligible students, or **${percent(row.placedPercent)}**${change(row)}.\n\n${list(
        [
          row.offers == null ? "" : `Offers: ${row.offers}`,
          row.companies == null ? "" : `Companies: ${row.companies}`,
          row.highestLakh == null ? "" : `Highest pay: ₹${row.highestLakh} lakh a year`,
          row.medianLakh == null ? "" : `Median pay: ₹${row.medianLakh} lakh a year`,
        ].filter(Boolean),
      )}\n\nThe median says more than the highest, because half of the students got less and half got more. Want to see which skills ${row.code} should work on?`,
      topic: "placements",
      offer: "gaps",
      focus,
      link: LINKS.market,
    };
  const ranked = placements.programmes
    .filter((item) => item.placedPercent != null)
    .sort((a, b) => (b.placedPercent ?? 0) - (a.placedPercent ?? 0));
  const lower = placements.programmes.filter(
    (item) =>
      item.placedPercent != null &&
      item.previousPlacedPercent != null &&
      item.placedPercent < item.previousPlacedPercent,
  ).length;
  const compared = placements.programmes.filter((item) => item.previousPlacedPercent != null).length;
  const [best] = ranked;
  const worst = ranked[ranked.length - 1];
  return {
    text: `In ${placements.academicYear}, **${count(placements.placed)} of ${count(placements.eligible)}** eligible students were placed (**${percent(placements.placedPercent)}**).${
      best && worst && best !== worst
        ? `\n\n- Highest: **${best.code}** ${percent(best.placedPercent)}\n- Lowest: **${worst.code}** ${percent(worst.placedPercent)}`
        : ""
    }${compared ? `\n- ${lower} of ${compared} programmes are below the year before` : ""}\n\nIf that year's drive was still running when the figures were published, the final number may be higher. These are the totals entered for your college. Shall I suggest how to improve them?`,
    topic: "placements",
    offer: "action_plan",
    link: LINKS.market,
  };
}

function marketText(
  market: HiringSummary,
  roles: Array<{ career: string; hiring: { category: string; changePercent: number } | null }>,
) {
  const unique = new Map<string, number>();
  for (const role of roles) if (role.hiring) unique.set(role.hiring.category, role.hiring.changePercent);
  const ranked = [...unique].sort((a, b) => b[1] - a[1]);
  const next = market.city?.forecast?.points[0];
  const month = next
    ? new Date(`${next.month}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
    : "";
  const lastYear =
    next &&
    market.city?.series.find(
      (item) => item.month === `${Number(next.month.slice(0, 4)) - 1}${next.month.slice(4)}`,
    );
  return `${market.city ? `Hiring in **${market.city.name}** is **${signed(market.city.changePercent)}** on last year, and India is ${signed(market.indiaChangePercent)}.` : `Hiring in India is **${signed(market.indiaChangePercent)}** on last year. There are no separate figures for your city.`}${
    ranked.length
      ? `\n\n- Growing most: ${words(ranked.slice(0, 2).map(([name, change]) => `**${name}** ${signed(change)}`))}\n- Growing least: **${ranked[ranked.length - 1][0]}** ${signed(ranked[ranked.length - 1][1])}`
      : ""
  }${next && lastYear ? `\n\nGLIDE's estimate for ${month} is ${signed((next.index / lastYear.index - 1) * 100)} on the same month last year. In past months this method was off by about ${market.city?.forecast?.typicalErrorPercent}%.` : ""}\n\nSource: ${market.source.name}. It follows one job site, not every job.`;
}

function cohortReply(
  topic: OrgTopic,
  data: InstitutionAnalytics,
  whole: InstitutionAnalytics,
  focus: OrgFocus,
): OrgReply {
  const scope = scopeName(whole, focus);
  const { totals } = data;
  const note = demonstration(data);
  const isWhole = !focus.programmeId && !focus.year;
  switch (topic) {
    case "readiness": {
      const programme = data.programmes[0];
      const years = isWhole || focus.year ? data.years : (programme?.years ?? data.years);
      const last = Math.max(...data.programmeOptions.map((item) => item.durationYears), 1);
      const comparison =
        !isWhole && totals.readinessPercent != null && whole.totals.readinessPercent != null
          ? (() => {
              const gap = Math.round(totals.readinessPercent) - Math.round(whole.totals.readinessPercent);
              return gap === 0
                ? " That's the same as the college average."
                : ` That's ${Math.abs(gap)} ${Math.abs(gap) === 1 ? "point" : "points"} ${gap > 0 ? "above" : "below"} the college average.`;
            })()
          : "";
      const [gap] = openGaps(data);
      return {
        text: `**${capital(scope)}**: readiness is **${percent(totals.readinessPercent)}** across ${count(totals.students)} students.${comparison}${
          !focus.year && years.length > 1
            ? `\n\n${list(years.map((item) => `${capital(yearName(item.year, last))}: ${percent(item.readinessPercent)}`))}`
            : ""
        }${gap ? `\n\nThe largest gap is **${gap.skill}** (${percent(gap.averageLevel)}, needs ${percent(gap.requiredLevel)}).` : ""} Want the full list of gaps?${note}`,
        topic,
        offer: "gaps",
        focus,
        link: LINKS.programmes,
      };
    }
    case "gaps": {
      const gaps = openGaps(data).slice(0, 5);
      return {
        text: gaps.length
          ? `Biggest skill gaps for **${scope}**:\n\n${list(gaps.map(gapLine))}\n\nCritical gaps: ${totals.criticalGaps}. High gaps: ${totals.highGaps}. Shall I suggest training for them?${note}`
          : `**${capital(scope)}** has no open skill gaps in the recorded results.${note}`,
        topic,
        offer: "training",
        focus,
        link: LINKS.gaps,
      };
    }
    case "strengths": {
      const best = data.skills
        .filter((item) => item.averageLevel != null && item.requiredLevel != null)
        .sort((a, b) => (a.gap ?? 0) - (b.gap ?? 0))
        .slice(0, 5);
      return {
        text: best.length
          ? `**${capital(scope)}** is closest to, or above, the required level in:\n\n${list(best.map((item) => `**${item.skill}**: ${percent(item.averageLevel)}, needs ${percent(item.requiredLevel)}`))}\n\nWant to see the gaps as well?${note}`
          : "There are no skill results to compare yet.",
        topic,
        offer: "gaps",
        focus,
        link: LINKS.talent,
      };
    }
    case "training": {
      const rows = data.priorities.slice(0, 4);
      return {
        text: rows.length
          ? `For **${scope}**, these would help the most students:\n\n${rows
              .map(
                (item, index) =>
                  `${index + 1}. **${item.skill}** for ${count(item.students)} students (${words(item.programmes.slice(0, 3))}${item.programmes.length > 3 ? " and others" : ""})${item.courses[0] ? `\n   Free start: ${item.courses[0].title}, ${item.courses[0].provider}` : ""}`,
              )
              .join(
                "\n",
              )}\n\nThe order counts both the size of the gap and how many students it affects. A two-week workshop with one small project at the end works better than a lecture. Want a full action plan?${note}`
          : `There are no open gaps for ${scope}, so no training stands out.${note}`,
        topic,
        offer: "action_plan",
        focus,
        link: LINKS.gaps,
      };
    }
    case "roles": {
      const ranked = data.roles
        .filter((item) => item.readinessPercent != null)
        .sort((a, b) => (b.readinessPercent ?? 0) - (a.readinessPercent ?? 0));
      if (!ranked.length) return { text: "There are no role results yet.", topic, focus, link: LINKS.roles };
      const line = (item: (typeof ranked)[number]) =>
        `**${item.career}** ${percent(item.readinessPercent)}${item.hiring ? `, hiring ${signed(item.hiring.changePercent)}` : ""}`;
      const growing = [...ranked]
        .filter((item) => (item.hiring?.changePercent ?? 0) > 0)
        .sort((a, b) => (b.hiring?.changePercent ?? 0) - (a.hiring?.changePercent ?? 0))[0];
      return {
        text: `Career readiness for **${scope}**:\n\n${list(ranked.slice(0, 4).map(line))}${ranked.length > 5 ? `\n\nFurthest away:\n\n${list(ranked.slice(-2).map(line))}` : ""}${growing ? `\n\nHiring is growing most for **${growing.career}** (${signed(growing.hiring?.changePercent ?? 0)}), so its missing skills are worth teaching first.` : ""} Name a career and I'll show its skills.${note}`,
        topic,
        offer: "training",
        focus,
        link: LINKS.roles,
      };
    }
    case "progress":
      return {
        text: `For **${scope}**:\n\n${list([
          `Finished a project: **${percent(totals.projectPercent)}**`,
          `Earned a certificate: **${percent(totals.certificationPercent)}**`,
          `Active in learning: **${percent(totals.learningPercent)}**`,
        ])}\n\nProjects matter most, because they give students something to show in an interview. Shall I suggest what to do?${note}`,
        topic,
        offer: "action_plan",
        focus,
        link: LINKS.overview,
      };
    case "headcount":
      return {
        text: `${
          isWhole
            ? `**${data.name}** has about **${count(totals.students)} students** in ${data.programmes.length} programmes:\n\n${list([...data.programmes].sort((a, b) => b.students - a.students).map((item) => `**${item.code}** ${count(item.students)}`))}`
            : `**${capital(scope)}** has about **${count(totals.students)} students**.`
        }${data.countSource === "provided" ? "" : "\n\nThe split between programmes and years is an estimate. Enter exact numbers in College Settings."}`,
        topic,
        focus,
        offer: "readiness",
        link: LINKS.settings,
      };
    case "action_plan": {
      const [first, second] = data.priorities;
      const ranked = rankedProgrammes(data);
      const lowest = ranked.length > 1 ? ranked[ranked.length - 1] : undefined;
      const missing = whole.emerging.find(
        (item) =>
          item.skills.some((skill) => !skill.inProgrammes) &&
          (isWhole ||
            item.programmes.some((code) => data.programmes.some((programme) => programme.code === code))),
      );
      const steps = [
        first
          ? `**Start with ${first.skill}${second ? `, then ${second.skill}` : ""}.** ${first.skill} is ${Math.round(first.gap ?? 0)} points below the need and affects ${count(first.students)} students.`
          : "",
        totals.projectPercent != null && totals.projectPercent < 60
          ? `**Give every student one finished project.** Only ${percent(totals.projectPercent)} have one now.`
          : "",
        lowest
          ? `**Give ${lowest.code} extra support.** It has the lowest readiness (${percent(lowest.readinessPercent)}); its largest gap is ${lowest.largestGap ?? "not recorded"}.`
          : "",
        data.placements
          ? `**Run mock tests and interviews before the drive.** ${percent(data.placements.placedPercent)} of eligible students were placed in ${data.placements.academicYear}.`
          : "",
        missing
          ? `**Add one new topic:** ${missing.name}, starting with ${words(
              missing.skills
                .filter((skill) => !skill.inProgrammes)
                .slice(0, 2)
                .map((skill) => skill.skill),
            )}.`
          : "",
        "**Measure again next semester** with the same skills, so you can see what worked.",
      ].filter(Boolean);
      return {
        text: `Here's what I would do for **${scope}**, in this order:\n\n${steps.map((step, index) => `${index + 1}. ${step}`).join("\n")}\n\nThis comes from your figures and simple rules; your teachers know the reasons behind them.${note}`,
        topic,
        offer: "training",
        focus,
        link: LINKS.gaps,
      };
    }
    default: {
      const ranked = rankedProgrammes(data);
      const [gap] = openGaps(data);
      const { placements } = data;
      const city = data.market.city;
      return {
        text: `**${capital(scope)} in short**\n\n${list(
          [
            `${count(totals.students)} students, average readiness **${percent(totals.readinessPercent)}**`,
            ranked.length > 1
              ? `Highest: **${ranked[0].code}** ${percent(ranked[0].readinessPercent)}. Lowest: **${ranked[ranked.length - 1].code}** ${percent(ranked[ranked.length - 1].readinessPercent)}`
              : "",
            `${totals.criticalGaps} critical and ${totals.highGaps} high skill gaps${gap ? `; the largest is **${gap.skill}**` : ""}`,
            `Projects ${percent(totals.projectPercent)}, certificates ${percent(totals.certificationPercent)}`,
            placements
              ? `Placements ${placements.academicYear}: **${percent(placements.placedPercent)}** of eligible students`
              : "",
            city ? `Hiring in ${city.name}: ${signed(city.changePercent)} on last year` : "",
          ].filter(Boolean),
        )}\n\nWant me to suggest what to do first?${note}`,
        topic: "overview",
        offer: "action_plan",
        focus,
        link: LINKS.overview,
      };
    }
  }
}

function rankingReply(data: InstitutionAnalytics, chosen: ProgrammeOption[], question: string): OrgReply {
  const note = demonstration(data);
  if (/\byears?\b/.test(plainText(question)) && !chosen.length) {
    const last = Math.max(...data.programmeOptions.map((item) => item.durationYears), 1);
    return {
      text: `Readiness by year:\n\n${list(data.years.map((item) => `${capital(yearName(item.year, last))}: **${percent(item.readinessPercent)}**`))}\n\nIt's normal for earlier years to be lower, because they haven't studied every subject yet.${note}`,
      topic: "ranking",
      offer: "gaps",
      link: LINKS.programmes,
    };
  }
  const placed = (code: string) =>
    data.placements?.programmes.find((item) => item.code === code)?.placedPercent;
  const line = (item: ProgrammeSummary) =>
    `**${item.code}** ${percent(item.readinessPercent)}, largest gap ${item.largestGap ?? "none"}${placed(item.code) == null ? "" : `, placed ${percent(placed(item.code))}`}`;
  const ranked = rankedProgrammes(data);
  if (chosen.length > 1) {
    const rows = ranked.filter((item) => chosen.some((option) => option.id === item.id));
    const [first, second] = rows;
    const gap = Math.round(first?.readinessPercent ?? 0) - Math.round(second?.readinessPercent ?? 0);
    return {
      text: `${list(rows.map(line))}\n\n${rows.length < 2 ? "I have results for only one of them." : gap < 2 ? "They're about level in readiness, so look at their gaps instead." : `**${first.code}** is ahead of ${second.code} by ${gap} points in readiness.`} Name one of them and I'll show its details.${note}`,
      topic: "ranking",
      offer: "gaps",
      link: LINKS.programmes,
    };
  }
  return {
    text: `Programmes by readiness:\n\n${ranked.map((item, index) => `${index + 1}. ${line(item)}`).join("\n")}\n\n${
      ranked.length > 1 &&
      (ranked[0].readinessPercent ?? 0) - (ranked[ranked.length - 1].readinessPercent ?? 0) < 15
        ? "The differences are fairly small, so the gap named next to each one matters more than its place."
        : `**${ranked[ranked.length - 1]?.code}** needs support first.`
    } Want the details of one? Just type its name.${note}`,
    topic: "ranking",
    offer: "gaps",
    link: LINKS.programmes,
  };
}

function skillReply(data: InstitutionAnalytics, skill: SkillSummary): OrgReply {
  const courses = data.priorities.find((item) => item.skill === skill.skill)?.courses ?? [];
  return {
    text: `${explain(definitionTerms(`what is ${skill.skill}`)) || `**${skill.skill}**`}\n\n${list(
      [
        `Average level: **${percent(skill.averageLevel)}**; careers need ${percent(skill.requiredLevel)}`,
        `Gap: ${skill.gap == null || skill.gap <= 0 ? "none" : `${Math.round(skill.gap)} points (${(skill.severity ?? "").toLowerCase()})`}`,
        `Needed in:  ${words(skill.programmes)}, about ${count(skill.students)} students`,
        skill.hiringChangePercent == null
          ? ""
          : `Hiring in careers that use it: ${signed(skill.hiringChangePercent)} on last year`,
        courses[0] ? `Free course: ${courses[0].title} (${courses[0].provider})` : "",
      ].filter(Boolean),
    )}\n\nWant the other gaps too?${demonstration(data)}`,
    topic: "gaps",
    offer: "gaps",
    link: LINKS.talent,
  };
}

function roleReply(data: InstitutionAnalytics, role: InstitutionAnalytics["roles"][number]): OrgReply {
  const short = role.skills
    .filter((item) => item.averageLevel != null && item.averageLevel < item.requiredLevel)
    .sort((a, b) => b.requiredLevel - (b.averageLevel ?? 0) - (a.requiredLevel - (a.averageLevel ?? 0)))
    .slice(0, 4);
  return {
    text: `**${role.career}**: readiness **${percent(role.readinessPercent)}** for about ${count(role.students)} students in ${words(role.programmes)}.${role.hiring ? ` Hiring for ${role.hiring.category} is ${signed(role.hiring.changePercent)} on last year.` : ""}${
      short.length
        ? `\n\nWhat holds them back:\n\n${list(short.map((item) => `**${item.skill}**: ${percent(item.averageLevel)}, needs ${percent(item.requiredLevel)}`))}`
        : "\n\nEvery listed skill is at the needed level."
    }\n\nShall I suggest training?${demonstration(data)}`,
    topic: "roles",
    offer: "training",
    link: LINKS.roles,
  };
}

function futureReply(data: InstitutionAnalytics, focus: OrgFocus): OrgReply {
  const code = data.programmeOptions.find((item) => item.id === focus.programmeId)?.code;
  const themes = data.emerging.filter((item) => !code || item.programmes.includes(code)).slice(0, 4);
  return {
    text: `${code ? `New areas that fit **${code}**` : "New areas worth preparing for"}:\n\n${list(
      themes.map((item) => {
        const absent = item.skills.filter((skill) => !skill.inProgrammes).map((skill) => skill.skill);
        return `**${item.name}** (${words(item.programmes.slice(0, 3))}). ${absent.length ? `Not in your target careers yet: ${words(absent)}` : "All its skills are already in your target careers"}`;
      }),
    )}\n\nThe easiest start is a short elective or a project topic, before changing the syllabus. This is GLIDE's reviewed list, not a prediction. Want training ideas?`,
    topic: "future",
    offer: "training",
    focus,
    link: LINKS.future,
  };
}

async function answerInstitution(
  topic: OrgTopic,
  question: string,
  context: OrgContext,
  focus: OrgFocus,
): Promise<OrgReply> {
  const whole = context.institution as InstitutionAnalytics;
  const chosen = programmesIn(question, whole.programmeOptions);
  switch (topic) {
    case "ranking":
      return rankingReply(whole, chosen, question);
    case "market":
      return {
        text: `${marketText(whole.market, whole.roles)} Want to see which roles your students are ready for?`,
        topic,
        offer: "roles",
        link: LINKS.market,
      };
    case "future":
      return futureReply(whole, focus);
    case "placements":
      return placementsReply(whole, { programmeId: focus.programmeId });
    case "data_source":
      return {
        text: `${whole.notice}\n\nPlacement totals are the ones entered for your college${whole.placements?.sourceUrl ? " with their public source" : ""}, and hiring figures come from ${whole.market.source.name}.${whole.resultSource === "demonstration" ? " So use the skill results to see how the analysis works, not to judge a programme." : ""} Want to know how to add your own results?`,
        topic,
        offer: "upload",
        link: LINKS.settings,
      };
    case "method":
      return {
        text: `For each career linked to a programme, GLIDE compares the students' average level in every skill with the level the career needs. Required skills count more than optional ones. The average over the careers is the programme's readiness, and bigger groups count more in the college figure.\n\nA **gap** is the needed level minus the average level, in points. From 32 points it's called critical, from 20 high and from 10 moderate. The hiring estimate takes the same month last year and adjusts it by the recent change.\n\nReadiness is not a placement chance. Want to know where the data comes from?`,
        topic,
        offer: "data_source",
        link: LINKS.programmes,
      };
    case "upload":
      return {
        text: `Everything is in **College Settings**:\n\n1. Add or change programmes, their length and student numbers.\n2. Download the results template, fill in group results for each programme and year, and upload it. Your figures then replace the demonstration ones.\n3. Enter your published placement totals for each year.\n\nUse group results only. Files with names, roll numbers or other student details are refused.`,
        topic,
        link: LINKS.settings,
      };
    case "individuals":
      return {
        text: "I can't show individual students. GLIDE keeps only group results for a college, with no names, roll numbers or contact details, so nobody can be singled out. I can show a programme or a year instead. Shall I list the biggest gaps?",
        topic,
        offer: "gaps",
      };
    case "help":
      return {
        text: `I answer from ${whole.shortName ?? whole.name}'s own figures. Try:\n\n${list([
          '"Give me a summary for my meeting"',
          '"How ready are final-year CSE students?"',
          '"Compare ECE and EEE"',
          '"What training should we run?"',
          '"How are our placements?"',
          '"How is hiring in our city?"',
          '"What should we do first?"',
        ])}\n\nYou can also name any skill or career.`,
        topic,
        link: LINKS.overview,
      };
    default: {
      const filtered = Boolean(focus.programmeId || focus.year);
      const data = filtered && context.loadCohort ? await context.loadCohort(focus) : whole;
      return cohortReply(topic, data, whole, filtered && context.loadCohort ? focus : {});
    }
  }
}

/* ---------- Business answers ---------- */

const REFERENCE =
  "\n\n*Workforce levels here are reference data for organisations like yours, not measurements of your employees.*";

function answerBusiness(topic: OrgTopic, context: OrgContext): OrgReply {
  const data = context.business as BusinessData;
  const gaps = [...data.gaps].sort((a, b) => b.gap - a.gap);
  const critical = gaps.filter((item) => item.severity === "Critical").length;
  const line = (item: BusinessGap) =>
    `**${item.capability}**: level ${percent(item.currentLevel)}, needs ${percent(item.requiredLevel)} (${item.severity.toLowerCase()}${item.relatedRoles[0] ? `; ${item.relatedRoles[0]}` : ""})`;
  switch (topic) {
    case "readiness": {
      const first = data.trend[0]?.coveragePercent;
      const latest = data.trend[data.trend.length - 1]?.coveragePercent;
      return {
        text: `Capability coverage is **${percent(data.coveragePercent)}**.${first != null && latest != null && data.trend.length > 1 ? ` Over the reference period it moved from ${percent(first)} to ${percent(latest)}.` : ""}\n\n${list(data.capabilities.slice(0, 5).map((item) => `**${item.capability}** ${percent(item.coveragePercent)}, ${item.gapCount} open gaps`))}\n\nWant the gaps one by one?${REFERENCE}`,
        topic,
        offer: "gaps",
        link: BUSINESS_LINKS.workforce,
      };
    }
    case "gaps":
      return {
        text: gaps.length
          ? `Your biggest capability gaps:\n\n${list(gaps.slice(0, 5).map(line))}\n\nShall I suggest whether to hire or train?${REFERENCE}`
          : "There are no open capability gaps.",
        topic,
        offer: "training",
        link: BUSINESS_LINKS.gaps,
      };
    case "strengths": {
      const best = [...data.capabilities].sort((a, b) => b.coveragePercent - a.coveragePercent).slice(0, 3);
      return {
        text: `Your best-covered areas:\n\n${list(best.map((item) => `**${item.capability}** ${percent(item.coveragePercent)}`))}\n\nWant to see the gaps too?${REFERENCE}`,
        topic,
        offer: "gaps",
        link: BUSINESS_LINKS.workforce,
      };
    }
    case "training":
      return {
        text: gaps.length
          ? `A simple rule: **train** when the gap is moderate and people know the basics; **hire** for the one or two largest gaps, because you can't hire for everything.\n\n${list(gaps.slice(0, 5).map((item, index) => `**${item.capability}** (${Math.round(item.gap)} points): ${index < 2 && item.severity === "Critical" ? "hire one experienced person who can also teach" : "train the team with a real task"}`))}\n\nWant a full action plan?${REFERENCE}`
          : "No open gap stands out, so choose training that your team asks for.",
        topic,
        offer: "action_plan",
        link: BUSINESS_LINKS.gaps,
      };
    case "roles":
      return {
        text: `Roles that matter most for your industry:\n\n${list(data.roles.slice(0, 5).map((item) => `**${item.career}**${item.hiring ? `, hiring ${signed(item.hiring.changePercent)} on last year` : ""}${item.relevantSkills.length ? `. Look for ${words(item.relevantSkills.slice(0, 3))}` : ""}`))}\n\nWhere hiring is growing fast, expect more competition for good people, so start early. Want to see the job market?`,
        topic,
        offer: "market",
        link: BUSINESS_LINKS.roles,
      };
    case "market":
      return {
        text: data.market
          ? `${marketText(data.market, data.roles)} Want to see the roles to plan for?`
          : "I can't see hiring figures right now.",
        topic,
        offer: "roles",
        link: BUSINESS_LINKS.market,
      };
    case "future":
      return {
        text: `Skills to prepare for:\n\n${list(data.future.slice(0, 5).map((item) => `**${item.skill}** (${item.horizon}). ${item.rationale}`))}\n\nThese are signals, not certainties. Try one small pilot before a large investment. Want training ideas?`,
        topic,
        offer: "training",
        link: BUSINESS_LINKS.future,
      };
    case "action_plan":
      return {
        text: `Here's a sensible order:\n\n${[
          gaps[0]
            ? `**Close ${gaps[0].capability} first.** It's ${Math.round(gaps[0].gap)} points below the need.`
            : "**Keep your current skills up to date.**",
          data.roles[0]
            ? `**Plan early for ${data.roles[0].career}.** It leads the role list for your industry.`
            : "",
          gaps[1] ? `**Train the team in ${gaps[1].capability}** with one real task, not only a course.` : "",
          data.future[0] ? `**Run one small pilot in ${data.future[0].skill}.**` : "",
          "**Check your own staff levels,** because the levels here are only a reference.",
        ]
          .filter(Boolean)
          .map((step, index) => `${index + 1}. ${step}`)
          .join("\n")}${REFERENCE}`,
        topic,
        offer: "gaps",
        link: BUSINESS_LINKS.gaps,
      };
    case "data_source":
      return {
        text: `${data.notice}\n\n${data.market ? `Hiring changes are real published figures from ${data.market.source.name}.` : ""} So use the workforce levels as a starting point and compare them with what you know about your team.`,
        topic,
        offer: "method",
      };
    case "method":
      return {
        text: "**Coverage** is how much of the needed level is reached, averaged over the listed capabilities. A **gap** is the needed level minus the current level, in points: critical from 32, high from 20, moderate from 10. The hiring estimate takes the same month last year and adjusts it by the recent change.",
        topic,
        offer: "data_source",
      };
    case "upload":
      return {
        text: "You can change your organisation's name, industry, size and city in Org Settings, and the analysis follows them. GLIDE doesn't take employee records for businesses, so workforce levels stay reference data. Colleges can upload group results.",
        topic,
        link: LINKS.settings,
      };
    case "individuals":
      return {
        text: "I can't show individual people. GLIDE doesn't hold your employee records, and an organisation can't open anyone's personal profile. I can show gaps and roles for the organisation as a whole. Shall I?",
        topic,
        offer: "gaps",
      };
    case "help":
      return {
        text: `I answer from ${context.name}'s figures in GLIDE. Try:\n\n${list([
          '"Give me a summary"',
          '"What are our biggest skill gaps?"',
          '"Should we hire or train?"',
          '"Which roles should we plan for?"',
          '"How is hiring in our city?"',
          '"What should we do first?"',
        ])}`,
        topic,
      };
    default: {
      const city = data.market?.city;
      return {
        text: `**${context.name} in short**\n\n${list(
          [
            `Capability coverage: **${percent(data.coveragePercent)}**`,
            `${critical} critical gaps${gaps[0] ? `; the largest is **${gaps[0].capability}**` : ""}`,
            data.roles[0] ? `Leading role: **${data.roles[0].career}**` : "",
            data.future[0] ? `Skill to prepare for: **${data.future[0].skill}**` : "",
            city ? `Hiring in ${city.name}: ${signed(city.changePercent)} on last year` : "",
          ].filter(Boolean),
        )}\n\nWant me to suggest what to do first?${REFERENCE}`,
        topic: "overview",
        offer: "action_plan",
        link: LINKS.overview,
      };
    }
  }
}

/* ---------- Conversation ---------- */

function smallTalk(text: string, name: string): OrgReply | undefined {
  const short = text.split(" ").length <= 5;
  if (/^(hi+|hey+|hello+|namaste|namaskara|good (morning|afternoon|evening))\b/.test(text) && short)
    return {
      text: `Hello! I'm the Copilot for ${name}. Shall I start with a short summary?`,
      offer: "overview",
    };
  if (/\b(thanks?|thank you|thx)\b/.test(text) && short)
    return { text: "You're welcome! Anything else you'd like to check?" };
  if (/\b(bye|good ?night|see you)\b/.test(text) && short)
    return { text: "Goodbye! I'll be here when you need the figures." };
  if (/\bhow are you\b|\bhow r u\b/.test(text))
    return {
      text: "I'm doing well, thank you! Would you like a quick summary of where things stand?",
      offer: "overview",
    };
  if (
    /\b(who are you|your name|are you (a |an )?(bot|robot|human|real|person|ai|chatgpt))\b|^what are you$/.test(
      text,
    )
  )
    return {
      text: "I'm GLIDE's Organisation Copilot. A small model on this page recognises your question, and fixed rules answer it from your organisation's figures. I'm not a large AI model like ChatGPT, and nothing is sent outside GLIDE.",
      offer: "help",
    };
  if (/^(great|nice|good|cool|awesome|perfect|super|ok thanks|got it)$/.test(text))
    return { text: "Good to hear! What shall we look at next?" };
  return undefined;
}

const YES = /^(yes|yeah|yep|yup|sure|ok|okay|haan|please|go on|go ahead|do it|show me)\b/;
const NO = /^(no|nope|nah|not now|later)\b/;
const MORE = /^(tell me more|more|why|details|explain|what else|go deeper)\b/;
/** Where "why?" or "tell me more" leads after each answer. */
const DEEPER: Partial<Record<OrgTopic, OrgTopic>> = {
  overview: "gaps",
  readiness: "gaps",
  ranking: "gaps",
  gaps: "training",
  strengths: "gaps",
  training: "action_plan",
  roles: "gaps",
  placements: "action_plan",
  market: "roles",
  future: "training",
  progress: "action_plan",
  headcount: "readiness",
  action_plan: "training",
  data_source: "method",
  method: "data_source",
};
/** Answers that make sense for one programme or year. */
const FOCUSED: OrgTopic[] = [
  "overview",
  "readiness",
  "gaps",
  "strengths",
  "training",
  "roles",
  "progress",
  "headcount",
  "action_plan",
  "placements",
  "future",
];

/** The full note about the data is shown once in a conversation, and a short one after that. */
export async function orgReply(
  question: string,
  context: OrgContext,
  history: CopilotMessage[] = [],
): Promise<OrgReply> {
  const reply = await findReply(question, context, history);
  const seen = (note: string) => history.some((message) => message.content.includes(note.trim()));
  let { text } = reply;
  if (seen(DEMONSTRATION)) text = text.replace(DEMONSTRATION, "\n\n*Demonstration data*");
  if (seen(REFERENCE)) text = text.replace(REFERENCE, "\n\n*Reference data*");
  return { ...reply, text };
}

async function findReply(
  question: string,
  context: OrgContext,
  history: CopilotMessage[],
): Promise<OrgReply> {
  const text = plainText(question);
  const last = [...history].reverse().find((message) => message.role === "assistant");
  const lastTopic = last?.topic as OrgTopic | undefined;
  const casual = smallTalk(text, context.name);
  if (casual) return casual;
  if (NO.test(text) && text.split(" ").length <= 4)
    return { text: "No problem. What would you like to look at instead?" };

  const college = context.institution;
  if (!college && !context.business)
    return context.needsSetup
      ? {
          text: "Your college isn't set up yet, so I have no figures to work with. Add your programmes in College Settings, and I can answer about readiness, gaps and training.",
          link: LINKS.settings,
        }
      : {
          text: "I can't load your organisation's figures right now. Please check your connection and try again.",
        };
  const answer = (topic: OrgTopic, focus: OrgFocus, asked = question) =>
    college
      ? answerInstitution(topic, asked, context, focus)
      : Promise.resolve(answerBusiness(topic, context));

  const isShort = text.split(" ").length <= 5;
  if (YES.test(text) && isShort && last?.offer) return answer(last.offer as OrgTopic, last.focus ?? {}, "");
  if (
    !yearIn(question, 5) &&
    MORE.test(text) &&
    isShort &&
    lastTopic &&
    !programmesIn(question, college?.programmeOptions ?? []).length
  )
    return answer(DEEPER[lastTopic] ?? "help", last?.focus ?? {}, "");

  const terms = definitionTerms(question);
  // Programme and year names say who the question is about, not what it asks.
  const programmes = college ? programmesIn(question, college.programmeOptions) : [];
  const lastYear = college
    ? (programmes[0]?.durationYears ??
      Math.max(...college.programmeOptions.map((item) => item.durationYears), 1))
    : 0;
  const year = college ? yearIn(question, lastYear) : undefined;
  const asked = programmes.length || year ? withoutNames(question, programmes) : question;
  const ranked = (college ? guessInstitution : guessBusiness)(asked)
    .map(({ intent, confidence }) => ({
      topic: intent,
      score:
        confidence + (HINTS.some(([pattern, topic]) => topic === intent && pattern.test(text)) ? HINT : 0),
    }))
    .sort((a, b) => b.score - a.score);
  const [best] = ranked;
  const guess = best.score > LIKELY && best.topic !== "off_topic" ? best.topic : undefined;

  if (college) {
    if (programmes.length > 1) return rankingReply(college, programmes, question);
    const role = named(question, college.roles, (item) => item.career);
    if (role) return roleReply(college, role);
    const skill = programmes.length ? undefined : named(question, college.skills, (item) => item.skill);
    if (skill && (!guess || !["market", "placements", "upload", "future"].includes(guess)))
      return skillReply(college, skill);
    if (programmes.length || year) {
      const focus: OrgFocus = { programmeId: programmes[0]?.id, year };
      // "And final year?" keeps the programme that was just discussed.
      if (!programmes.length && isShort && last?.focus?.programmeId)
        focus.programmeId = last.focus.programmeId;
      const followsUp = /^(and|what about|how about)\b/.test(text) || !guess;
      const topic =
        followsUp && lastTopic && FOCUSED.includes(lastTopic)
          ? lastTopic
          : guess && guess !== "ranking"
            ? guess
            : "readiness";
      return answer(topic, focus);
    }
  } else if (context.business) {
    const gap = named(question, context.business.gaps, (item) => item.capability);
    if (gap)
      return {
        text: `**${gap.capability}** is at ${percent(gap.currentLevel)} and needs ${percent(gap.requiredLevel)}: a gap of ${Math.round(gap.gap)} points (${gap.severity.toLowerCase()}). It matters for ${words(gap.relatedRoles.slice(0, 3)) || "several roles"}. Shall I suggest whether to hire or train?${REFERENCE}`,
        topic: "gaps",
        offer: "training",
        link: BUSINESS_LINKS.gaps,
      };
    const role = named(question, context.business.roles, (item) => item.career);
    if (role)
      return {
        text: `**${role.career}**${role.hiring ? `: hiring for ${role.hiring.category} is ${signed(role.hiring.changePercent)} on last year` : " is on your industry's role list"}. Look for ${words(role.relevantSkills.slice(0, 4)) || "related project work"}. Ask candidates to explain one real project; it tells you more than a certificate.`,
        topic: "roles",
        offer: "market",
        link: BUSINESS_LINKS.roles,
      };
  }
  if (terms.length) return { text: explain(terms), topic: "future", offer: "future" };
  if (guess) return answer(guess, {});
  if (best.topic !== "off_topic" && best.score > MAYBE)
    return {
      text: "I'm not sure I understood that. Did you mean one of these?",
      suggestions: ranked
        .flatMap(({ topic }) => (topic === "off_topic" ? [] : [SUGGESTED[topic]]))
        .slice(0, 3),
    };
  return {
    text: `I don't have an answer to that, and I'd rather not guess. I know ${context.name}'s skills, gaps${college ? ", placements" : ", roles"} and the job market.`,
    suggestions: [SUGGESTED.overview, SUGGESTED.gaps, SUGGESTED.action_plan],
  };
}

export async function orgReplyTo(
  question: string,
  context: OrgContext,
  history: CopilotMessage[],
): Promise<CopilotMessage> {
  const [{ text, ...rest }] = await Promise.all([
    orgReply(question, context, history),
    // A short pause reads more naturally than an instant answer.
    new Promise((resolve) => setTimeout(resolve, 450)),
  ]);
  return { id: generateId(), role: "assistant", content: text, timestamp: Date.now(), ...rest };
}
