import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { chatReply } from "../src/lib/data/copilotChat.ts";
import { definitionTerms, explain } from "../src/lib/data/glossary.ts";
import { orgReply, programmesIn, yearIn } from "../src/lib/data/orgCopilot.ts";

// Questions written separately from the examples the Copilots learn from.
const questions = JSON.parse(readFileSync(new URL("./copilotQuestions.json", import.meta.url), "utf8"));

const person = {
  firstName: "Asha",
  targetCareer: "Data Scientist",
  careerDomain: "Technology & Data",
  skills: ["Python", "SQL"],
  skillGaps: [
    { skill: "Statistics", importance: "high", evidencePresent: false, status: "missing" },
    { skill: "Python", importance: "high", evidencePresent: true, status: "acquired" },
  ],
  strengths: [
    { skill: "Python", percent: 72, evidence: ["2 projects"] },
    { skill: "SQL", percent: 61, evidence: ["1 resume mention"] },
  ],
  readiness: {
    score: 64,
    parts: [
      { label: "Required Skill Coverage", score: 90 },
      { label: "Experience Alignment", score: 20 },
    ],
  },
  hiring: {
    city: { name: "Bengaluru", changePercent: 2 },
    career: { career: "Data Scientist", category: "Research and analytics", changePercent: 5 },
    skills: [{ skill: "Statistics", changePercent: 5, careerCount: 9 }],
    sourceName: "Test source",
  },
  certifications: [{ name: "Test certificate", provider: "Provider", fit: 80 }],
  courses: { Statistics: [{ title: "Statistics 101", provider: "Open University" }] },
  careers: [
    {
      role: "Data Scientist",
      match: 70,
      matched: ["Python"],
      missing: ["Statistics"],
      description: "Studies data.",
    },
    { role: "Data Analyst", match: 66, matched: ["SQL"], missing: ["Excel"], description: "Explains data." },
    { role: "Civil Engineer", match: 12, matched: [], missing: ["CAD"], description: "Designs structures." },
  ],
};

const programme = (id, code, name, readinessPercent, largestGap) => ({
  id,
  code,
  name,
  durationYears: 4,
  students: 200,
  readinessPercent,
  largestGap,
  years: [1, 2, 3, 4].map((year) => ({ year, students: 50, readinessPercent: 40 + year * 10 })),
});
const programmes = [
  programme("cse", "CSE", "Computer Science and Engineering", 70, "Python"),
  programme("aiml", "CSE (AI & ML)", "Computer Science and Engineering (AI & ML)", 66, "Deep Learning"),
  programme("ise", "ISE", "Information Science and Engineering", 60, "Linux"),
  programme("aids", "AI & DS", "Artificial Intelligence and Data Science", 68, "Statistics"),
  programme("ai", "AI & ML", "Artificial Intelligence and Machine Learning", 67, "Deep Learning"),
  programme("ece", "ECE", "Electronics and Communication Engineering", 64, "Verilog"),
  programme("eee", "EEE", "Electrical and Electronics Engineering", 65, "Power Systems"),
  programme("me", "ME", "Mechanical Engineering", 71, "CAD"),
  programme("cv", "CV", "Civil Engineering", 74, "Surveying"),
  programme("ae", "AE", "Aeronautical Engineering", 73, "Aerodynamics"),
];
const python = {
  skillId: "1",
  skill: "Python",
  category: "Technology",
  programmes: ["CSE", "ISE"],
  students: 400,
  evidencePercent: 40,
  averageLevel: 44,
  requiredLevel: 75,
  gap: 31,
  severity: "High",
  hiringChangePercent: 9,
  careerCount: 4,
};
const analytics = {
  name: "Test College",
  shortName: "TC",
  location: "Bengaluru",
  approximateStudents: 2000,
  programmeOptions: programmes.map(({ id, name, code, durationYears }) => ({
    id,
    name,
    code,
    durationYears,
  })),
  resultSource: "demonstration",
  countSource: "provided",
  notice: "Synthetic demonstration results.",
  totals: {
    students: 2000,
    studentsWithResults: 2000,
    readinessPercent: 68,
    evidencePercent: 40,
    criticalGaps: 1,
    highGaps: 2,
    projectPercent: 44,
    certificationPercent: 20,
    learningPercent: 38,
  },
  programmes,
  years: [1, 2, 3, 4].map((year) => ({ year, students: 500, readinessPercent: 40 + year * 10 })),
  skills: [python],
  categories: [],
  roles: [
    {
      careerId: "1",
      career: "Data Analyst",
      domain: "Technology & Data",
      programmes: ["ISE"],
      students: 200,
      readinessPercent: 63,
      hiring: { category: "Research and analytics", changePercent: 5 },
      skills: [{ skill: "SQL", required: true, requiredLevel: 75, averageLevel: 40 }],
    },
  ],
  priorities: [{ ...python, courses: [{ title: "CS50 Python", provider: "Harvard" }] }],
  emerging: [
    {
      name: "Generative AI",
      rationale: "",
      programmes: ["AI & DS"],
      skills: [{ skill: "LLMs", inProgrammes: false, averageLevel: null }],
    },
  ],
  placements: {
    sourceUrl: null,
    academicYear: "2025-26",
    eligible: 100,
    placed: 40,
    placedPercent: 40,
    programmes: [
      {
        programme: "Computer Science and Engineering",
        code: "CSE",
        academicYear: "2025-26",
        eligible: 100,
        placed: 40,
        placedPercent: 40,
        offers: 45,
        companies: 20,
        highestLakh: 12,
        medianLakh: 4,
        previousYear: "2024-25",
        previousPlacedPercent: 50,
      },
    ],
  },
  market: {
    city: { name: "Bengaluru", changePercent: 2, series: [], forecast: null },
    indiaChangePercent: 2,
    source: { name: "Test source", url: "", comparison: "", note: "", reviewedOn: "" },
  },
};
const college = {
  name: "Test College",
  institution: analytics,
  loadCohort: async ({ programmeId }) => ({
    ...analytics,
    programmes: programmes.filter((item) => !programmeId || item.id === programmeId),
    totals: { ...analytics.totals, readinessPercent: 81 },
  }),
};
const business = {
  name: "Acme",
  business: {
    coveragePercent: 59,
    gaps: [
      {
        capability: "Computer Vision",
        category: "Data",
        currentLevel: 45,
        requiredLevel: 85,
        gap: 40,
        severity: "Critical",
        relatedRoles: ["Computer Vision Engineer"],
      },
    ],
    capabilities: [{ capability: "Data", coveragePercent: 58, gapCount: 3 }],
    trend: [],
    roles: [{ career: "Data Analyst", relevantSkills: ["SQL"], hiring: null }],
    future: [{ skill: "LLMs", horizon: "12 months", rationale: "Growing.", relatedRoles: [] }],
    market: null,
    notice: "Reference data only.",
  },
};

async function talk(context, ...prompts) {
  const history = [];
  for (const prompt of prompts) {
    const reply = await orgReply(prompt, context, history);
    history.push({ id: "u", role: "user", content: prompt, timestamp: 0 });
    history.push({ id: "a", role: "assistant", content: reply.text, timestamp: 0, ...reply });
  }
  return history.filter((message) => message.role === "assistant");
}

/** At least nine in ten questions must reach the right topic. */
async function assertUnderstands(sets, topicOf) {
  const missed = [];
  let total = 0;
  for (const [topic, list] of Object.entries(sets))
    for (const question of list) {
      total++;
      const found = await topicOf(question);
      if (found !== topic) missed.push(`${question} -> ${found}, not ${topic}`);
    }
  assert.ok(missed.length <= total * 0.1, `${missed.length} of ${total} missed:\n${missed.join("\n")}`);
}

test("the career Copilot understands questions it was not taught", () =>
  assertUnderstands(questions.career, (question) => chatReply(question, person, []).topic));

test("the Organisation Copilot understands questions it was not taught", () =>
  assertUnderstands(questions.organisation, async (question) => (await orgReply(question, college)).topic));

test("copes with spelling mistakes and two questions at once", () => {
  assert.equal(chatReply("wat shud i lern next", person).topic, "learn");
  assert.equal(chatReply("recomend sum projets", person).topic, "project");
  const both = chatReply("How ready am I and what should I learn next?", person).text;
  assert.match(both, /64%/);
  assert.match(both, /Statistics/);
});

test("does not answer general questions", async () => {
  for (const question of ["who won the election", "how to bake a cake", "what is the capital of france"]) {
    assert.match(chatReply(question, person).text, /not sure|outside|understood/, question);
    assert.equal((await orgReply(question, college)).topic, undefined, question);
  }
});

test("explains skills and careers and compares them", () => {
  assert.deepEqual(definitionTerms("difference between ML and deep learning"), [
    "Machine Learning",
    "Deep Learning",
  ]);
  assert.deepEqual(definitionTerms("what is the demand for python"), []);
  assert.match(explain(["LLMs"]), /are Large Language Models/);
  assert.match(chatReply("what is RAG?", person).text, /Retrieval-Augmented Generation/);
  assert.match(chatReply("how do I become a data analyst", person).text, /66%.*Excel/s);
  assert.match(chatReply("compare data scientist and civil engineer", person).text, /closer to your profile/);
});

test("study plans follow the time asked for and skip skills that are finished", () => {
  const plan = chatReply("make a 6 week plan", person).text;
  assert.match(plan, /6-week plan/);
  assert.match(plan, /Statistics/);
  assert.doesNotMatch(plan, /Python/);
  assert.match(chatReply("plan my next 3 months", person).text, /12-week plan/);
});

test("reads programmes and years the way people write them", () => {
  const codes = (question) => programmesIn(question, analytics.programmeOptions).map((item) => item.code);
  assert.deepEqual(codes("compare cse and CSE (AI & ML)"), ["CSE", "CSE (AI & ML)"]);
  assert.deepEqual(codes("how is mechanical doing"), ["ME"]);
  assert.deepEqual(codes("tell me about ai and ds"), ["AI & DS"]);
  assert.deepEqual(codes("tell me what is wrong"), []);
  assert.deepEqual(codes("how is ME doing"), ["ME"]);
  assert.equal(yearIn("final year students", 4), 4);
  assert.equal(yearIn("3rd year", 4), 3);
  assert.equal(yearIn("compared with last year", 4), undefined);
});

test("keeps the programme in mind and labels demonstration data", async () => {
  const [first, second, third] = await talk(college, "how ready are cse students", "and third year?", "yes");
  assert.match(first.content, /CSE.*81%/s);
  assert.match(first.content, /demonstration data, not real students/);
  assert.deepEqual(second.focus, { programmeId: "cse", year: 3 });
  assert.match(second.content, /Third year CSE/);
  assert.equal(third.topic, "gaps");
  const [placed, other] = await talk(college, "how are our placements", "what about CSE");
  assert.match(placed.content, /40 of 100/);
  assert.match(other.content, /CSE placements.*50%/s);
});

test("never shows individual students or invents figures", async () => {
  assert.match((await orgReply("list the names of weak students", college)).text, /can't show individual/);
  assert.match((await orgReply("show me rahul's score", college)).text, /can't show individual/);
  const empty = { ...college, institution: { ...analytics, placements: null } };
  assert.match((await orgReply("how are our placements", empty)).text, /No placement figures/);
  assert.match((await orgReply("summary", { name: "New", needsSetup: true })).text, /isn't set up yet/);
  assert.match((await orgReply("summary", { name: "New" })).text, /can't load/);
});

test("businesses get their own answers without college words", async () => {
  const replies = await talk(
    business,
    "give me a summary",
    "yes",
    "should we hire or train",
    "who is my worst employee",
  );
  assert.match(replies[0].content, /59%.*reference data/s);
  assert.match(replies[1].content, /Computer Vision/);
  assert.match(replies[2].content, /hire/);
  assert.match(replies[3].content, /can't show individual/);
  for (const { content } of replies) assert.doesNotMatch(content, /student|programme|placement/i);
});
