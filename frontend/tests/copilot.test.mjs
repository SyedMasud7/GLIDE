import assert from "node:assert/strict";
import test from "node:test";

import { buildCopilotResponse, detectCopilotIntent, GENERIC_FALLBACK } from "../src/lib/data/copilot.ts";

const context = {
  skillGaps: [
    {
      skill: "Model Deployment",
      importance: "critical",
      evidencePresent: false,
      rationale: "Required for production delivery.",
    },
    { skill: "Deep Learning", importance: "high" },
  ],
  nextBestMoves: [
    { title: "Build a model deployment project", reason: "Apply the priority gap in a portfolio project." },
  ],
  roadmapRecommendations: [
    { title: "Study model serving fundamentals", description: "Follow the first roadmap module." },
  ],
  projectRecommendations: [
    {
      title: "Build a model deployment project",
      description: "Deploy a small model behind a documented API.",
      relatedSkills: ["Model Deployment"],
      expectedOutcome: "A tested API, deployment notes, and a short case study.",
    },
  ],
};

test("detects learning-next questions", () => {
  assert.equal(detectCopilotIntent("Based on my profile, what should I learn next?"), "learning_next");
});

test("answers learning-next from supplied profile data without hard-coded career data", () => {
  const response = buildCopilotResponse("What should I learn next?", "Design", "Product Designer", context);
  assert.match(response, /Product Designer/);
  assert.match(response, /Model Deployment/);
  assert.match(response, /model deployment project/);
  assert.doesNotMatch(response, /AI\/ML Engineer/);
});

test("supports skill-gap and next-move intents", () => {
  assert.match(
    buildCopilotResponse("What are my biggest skill gaps?", "Data", "Data Analyst", context),
    /Model Deployment/,
  );
  assert.match(
    buildCopilotResponse("Suggest my next move.", "Data", "Data Analyst", context),
    /Build a model deployment project/,
  );
});

test("distinguishes existing evidence from a missing skill", () => {
  const existingEvidence = buildCopilotResponse("What should I learn next?", "Data", "Data Analyst", {
    skillGaps: [{ skill: "Artificial Intelligence", importance: "moderate", evidencePresent: true }],
  });
  const missingEvidence = buildCopilotResponse("What should I learn next?", "Data", "Data Analyst", {
    skillGaps: [{ skill: "Statistics", importance: "high", evidencePresent: false }],
  });
  assert.match(existingEvidence, /contains evidence.*no proficiency level/i);
  assert.match(missingEvidence, /Nothing in your profile shows Statistics yet/);
});

test("returns a concrete project recommendation without duplicated next wording", () => {
  const genericProjectContext = {
    ...context,
    skillGaps: [{ skill: "Artificial Intelligence", importance: "moderate", evidencePresent: true }],
    projectRecommendations: [
      {
        title: "Build an applied technology solution",
        description: "Create a small solution.",
        relatedSkills: [],
      },
    ],
  };
  const response = buildCopilotResponse(
    "What should I learn next? Please suggest a practical project.",
    "Technology & Data",
    "AI/ML Engineer",
    genericProjectContext,
  );
  assert.match(response, /Document Intelligence API/);
  assert.match(response, /Problem:/);
  assert.match(response, /Objective:/);
  assert.match(response, /Suggested technologies:.*Python.*FastAPI.*spaCy/);
  assert.match(response, /Steps:/);
  assert.match(response, /Deliverable:/);
  assert.match(response, /Evaluation:/);
  assert.doesNotMatch(response, /Next:\s*Next:/i);
});

test("keeps the generic fallback for unsupported questions", () => {
  assert.equal(
    buildCopilotResponse("Tell me a joke about databases.", "Data", "Data Analyst", context),
    GENERIC_FALLBACK,
  );
});
