export type MessageRole = "user" | "assistant";

export interface CopilotMessage {
  id: string;
  role: MessageRole;
  content: string; // May contain the token [CARD:TARGET_CAREER]
  timestamp: number;
  /** Subject of an answer and what "yes" refers to; used for follow-up questions. */
  topic?: string;
  offer?: string;
  /** Programme and year an Organisation answer was about. */
  focus?: { programmeId?: string; year?: number };
  /** The page that shows more about the answer. */
  link?: { label: string; to: string };
  /** Questions the person can send with one click. */
  suggestions?: string[];
}

export interface CopilotState {
  messages: CopilotMessage[];
}

export function loadCopilotState(accountId: string): CopilotState {
  try {
    const saved = localStorage.getItem(`glide_copilot_${accountId}`);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (isCopilotState(parsed)) {
        return parsed;
      }
    }
  } catch (e) {
    console.error("Failed to load copilot state", e);
  }
  return { messages: [] };
}

function isCopilotState(value: unknown): value is CopilotState {
  if (!value || typeof value !== "object" || !Array.isArray((value as { messages?: unknown }).messages)) {
    return false;
  }
  return (value as { messages: unknown[] }).messages.every((message) => {
    if (!message || typeof message !== "object") return false;
    const item = message as Partial<CopilotMessage>;
    return (
      typeof item.id === "string" &&
      (item.role === "user" || item.role === "assistant") &&
      typeof item.content === "string" &&
      typeof item.timestamp === "number"
    );
  });
}

export function saveCopilotState(accountId: string, state: CopilotState) {
  try {
    localStorage.setItem(`glide_copilot_${accountId}`, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save copilot state", e);
  }
}

export function clearCopilotState(accountId: string) {
  try {
    localStorage.removeItem(`glide_copilot_${accountId}`);
  } catch (e) {
    console.error("Failed to clear copilot state", e);
  }
}

// Generate a random ID for messages
export function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

export type CopilotIntent =
  | "learning_next"
  | "skill_gaps"
  | "next_move"
  | "project"
  | "career_context"
  | "resume_help"
  | "general_help"
  | "greeting"
  | "unsupported";

export interface CopilotSkillGap {
  skill: string;
  importance?: string;
  status?: string;
  evidencePresent?: boolean;
  gap?: number;
  currentLevel?: number | string;
  requiredLevel?: number | string;
  rationale?: string;
}

export interface CopilotRecommendation {
  title: string;
  reason?: string;
  description?: string;
  priority?: string;
  relatedSkills?: string[];
  expectedOutcome?: string;
  difficulty?: string;
  estimatedHours?: number;
}

export interface CopilotContext {
  skillGaps?: CopilotSkillGap[];
  nextBestMoves?: CopilotRecommendation[];
  roadmapRecommendations?: CopilotRecommendation[];
  projectRecommendations?: CopilotRecommendation[];
  loading?: boolean;
}

export const GENERIC_FALLBACK =
  "I can help with that. Could you provide a bit more detail about what you're trying to achieve?";

export function detectCopilotIntent(prompt: string): CopilotIntent {
  const p = prompt.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
  if (/(learn|study|develop|improve|build).*(next|first)|what should i learn|learn next/.test(p))
    return "learning_next";
  if (/skill gap|biggest gap|missing skill|what am i missing|where are my gaps/.test(p)) return "skill_gaps";
  if (/next move|what should i do next|suggest.*move|recommend.*next/.test(p)) return "next_move";
  if (/\bproject\b|hands on|hands-on/.test(p)) return "project";
  if (/career|compare|vector/.test(p)) return "career_context";
  if (/resume|portfolio/.test(p)) return "resume_help";
  if (/goal|help|what can you do/.test(p)) return "general_help";
  if (/\b(hello|hi|hey)\b/.test(p)) return "greeting";
  return "unsupported";
}

function priorityRank(value?: string): number {
  const priority = value?.toLowerCase();
  if (priority === "critical") return 0;
  if (priority === "high") return 1;
  if (priority === "moderate" || priority === "medium") return 2;
  return 3;
}

/** Skills still to learn or strengthen, most important first. */
export function validGaps(gaps: CopilotSkillGap[] | undefined): CopilotSkillGap[] {
  return (gaps || [])
    .filter(
      (gap) => typeof gap.skill === "string" && gap.skill.trim().length > 0 && gap.status !== "acquired",
    )
    .sort((left, right) => priorityRank(left.importance) - priorityRank(right.importance));
}

function validRecommendations(recommendations: CopilotRecommendation[] | undefined): CopilotRecommendation[] {
  return (recommendations || []).filter(
    (recommendation) => typeof recommendation.title === "string" && recommendation.title.trim().length > 0,
  );
}

function cleanRecommendationTitle(title: string): string {
  return title.replace(/^(?:next:\s*)+/i, "").trim();
}

function isProjectRequest(prompt: string): boolean {
  return /\bproject\b|hands[- ]on|portfolio artifact|practical build/i.test(prompt);
}

function isConcreteProject(
  project: CopilotRecommendation | undefined,
  gap: CopilotSkillGap | undefined,
): boolean {
  if (!project || !gap) return false;
  if (/applied technology solution|applied solution/i.test(project.title)) return false;
  return (project.relatedSkills || []).some((skill) => skill.toLowerCase() === gap.skill.toLowerCase());
}

function suggestedProjectForGap(targetCareer: string, gap: CopilotSkillGap): string {
  const skill = gap.skill.toLowerCase();
  if (skill === "artificial intelligence" || skill === "ai") {
    return `Suggested project idea (derived from your **${gap.skill}** gap; not an existing catalog item or market claim): **Build a Document Intelligence API**.\n\nProblem: Manual document triage makes it difficult to classify incoming text consistently and extract useful fields.\n\nObjective: Build a small service that classifies a bounded set of document types and returns structured fields, giving you demonstrable ${gap.skill} evidence for ${targetCareer}.\n\nSuggested technologies: Python, FastAPI, and spaCy, using a small labelled sample you create for the project.\n\nSteps:\n1. Choose two or three document categories and define the fields each category should return.\n2. Create a small labelled sample, then implement text cleaning and classification/extraction rules with spaCy.\n3. Expose one FastAPI endpoint that accepts text and returns the category, extracted fields, and a confidence or explanation field.\n4. Add tests for representative inputs, ambiguous text, and malformed requests.\n5. Write a short README covering design choices, limitations, and how to run the service.\n\nDeliverable: A runnable repository with the API, sample requests/responses, tests, and a short case study.\n\nEvaluation: Hold out a small labelled test set, report classification accuracy and field-extraction errors, and document where the system fails.`;
  }

  return `Suggested project idea (derived from your **${gap.skill}** gap; not an existing catalog item or market claim): **Build a ${gap.skill} evidence project for ${targetCareer}**.\n\nProblem: Your current profile needs a practical artifact that makes ${gap.skill} capability observable.\n\nObjective: Apply ${gap.skill} to one bounded problem related to ${targetCareer}.\n\nTools: use the tools normally used for ${gap.skill} in your field.\n\nSteps:\n1. Choose one real problem and decide how you will measure success.\n2. Produce a small first version using ${gap.skill}.\n3. Check it with an example, a calculation or feedback from someone in the field.\n4. Write down your choices, sources and limits.\n\nDeliverable: A short case study with your work, such as a report, drawing, model, plan or working sample.\n\nEvaluation: Compare the result with your measure of success and record what you would improve.`;
}

function buildProjectResponse(
  targetCareer: string,
  gap: CopilotSkillGap | undefined,
  project: CopilotRecommendation | undefined,
): string {
  if (project && gap) {
    const title = cleanRecommendationTitle(project.title);
    const skill = gap.skill;
    const objective =
      project.description ||
      `Build a bounded project that demonstrates ${skill || "the selected skill"} in a useful context.`;
    const output =
      project.expectedOutcome ||
      `A documented portfolio artifact showing how you applied ${skill || "the target skill"}.`;
    const technologies = project.relatedSkills?.length ? project.relatedSkills.join(", ") : skill;
    return `For your ${targetCareer} profile, build **${title}** to strengthen **${skill}**.\n\nProblem: Turn the ${skill} gap into demonstrable evidence for the target career.\n\nObjective: ${objective}\n\nSkills to use: ${technologies}\n\nSteps:\n1. Choose one real problem and decide how you will measure success.\n2. Produce a small first version using ${skill}.\n3. Check it with an example, a calculation or feedback from someone in the field.\n4. Write down your choices, sources and limits.\n\nDeliverable: ${output}\n\nEvaluation: Compare the result with your measure of success and record what you would improve.`;
  }

  if (gap) {
    return suggestedProjectForGap(targetCareer, gap);
  }

  return `I do not have a current project recommendation or identified skill gap for your ${targetCareer} profile yet. Open Recommendations after your profile data loads, then ask me for a practical project.`;
}

function buildLearningNextResponse(prompt: string, targetCareer: string, context: CopilotContext): string {
  if (context.loading)
    return `I am still loading your profile evidence for ${targetCareer}. Please try that question again in a moment.`;

  const gaps = validGaps(context.skillGaps);
  const roadmap = validRecommendations(context.roadmapRecommendations);
  const moves = validRecommendations(context.nextBestMoves);
  const projects = validRecommendations(context.projectRecommendations);
  const firstGap = gaps[0];
  const nextAction =
    [...moves, ...roadmap].find(
      (recommendation) =>
        firstGap &&
        cleanRecommendationTitle(recommendation.title).toLowerCase().includes(firstGap.skill.toLowerCase()),
    ) ||
    moves[0] ||
    roadmap[0];

  if (isProjectRequest(prompt)) {
    const project = projects.find((recommendation) => isConcreteProject(recommendation, firstGap));
    return buildProjectResponse(targetCareer, firstGap, project);
  }

  if (!firstGap) {
    if (nextAction) {
      return `I do not have a current missing-skill record for your ${targetCareer} profile. The existing recommendation data suggests starting with **${cleanRecommendationTitle(nextAction.title)}**. ${nextAction.reason || nextAction.description || "Review this recommendation in your learning roadmap."}`;
    }
    return `I do not have current skill-gap or roadmap data for your ${targetCareer} profile yet. Open Skill Intelligence or Learning Roadmap after your profile data finishes loading, then ask me again.`;
  }

  const evidenceReason = firstGap.evidencePresent
    ? firstGap.currentLevel
      ? `Your profile has evidence at ${firstGap.currentLevel}, but the career needs a higher level.`
      : `Your profile or resume contains evidence for ${firstGap.skill}, but no proficiency level is recorded yet.`
    : `Nothing in your profile shows ${firstGap.skill} yet.`;
  const priorityReason =
    firstGap.rationale &&
    !/no profile evidence|proficiency is not reported|reported level is below/i.test(firstGap.rationale)
      ? firstGap.rationale
      : "";
  const actionText = nextAction
    ? `Next: **${cleanRecommendationTitle(nextAction.title)}**. ${nextAction.reason || nextAction.description || "Open the recommendation in your learning roadmap."}`
    : "Next: open the Learning Roadmap to choose a focused activity for this gap.";
  return `For your ${targetCareer} profile, prioritize **${firstGap.skill}**. ${evidenceReason}${priorityReason ? ` ${priorityReason}` : ""} ${actionText}`;
}

export function buildCopilotResponse(
  prompt: string,
  userDomain: string,
  targetCareer: string,
  context: CopilotContext = {},
): string {
  const intent = detectCopilotIntent(prompt);
  if (intent === "learning_next") return buildLearningNextResponse(prompt, targetCareer, context);

  if (intent === "skill_gaps") {
    const gaps = validGaps(context.skillGaps);
    if (!gaps.length)
      return context.skillGaps
        ? `You meet every skill level GLIDE lists for ${targetCareer}. Well done! Now show it: a finished project counts more than another course.`
        : `I do not have current skill-gap data for your ${targetCareer} profile yet. Please open Skill Intelligence after your profile data loads.`;
    return `These are the gaps that matter most for ${targetCareer}:\n\n${gaps
      .slice(0, 3)
      .map((gap) => `- **${gap.skill}** (${gap.importance || "normal"} priority)`)
      .join(
        "\n",
      )}\n\nThey come from comparing your profile with what the career needs, and closing them doesn't guarantee a job.`;
  }

  if (intent === "next_move") {
    const nextAction =
      validRecommendations(context.nextBestMoves)[0] ||
      validRecommendations(context.roadmapRecommendations)[0];
    if (!nextAction)
      return `I do not have a current next-best-move recommendation for your ${targetCareer} profile yet. Please open Recommendations after your profile data loads.`;
    return `For your ${targetCareer} profile, your next recommended move is **${cleanRecommendationTitle(nextAction.title)}**. ${nextAction.reason || nextAction.description || "Review it in Recommendations to see the supporting profile evidence."}`;
  }

  if (intent === "project") {
    const firstGap = validGaps(context.skillGaps)[0];
    const project = validRecommendations(context.projectRecommendations).find((recommendation) =>
      isConcreteProject(recommendation, firstGap),
    );
    return buildProjectResponse(targetCareer, firstGap, project);
  }

  if (intent === "career_context") {
    return `I've processed your latest profile data against the market context available to GLIDE. Your selected target career is ${targetCareer}; any market signals are labelled by source and freshness. How would you like to proceed?\n\n[CARD:TARGET_CAREER]`;
  }
  if (intent === "resume_help") {
    return `To optimize your portfolio and resume for ${targetCareer} roles, you should highlight quantifiable achievements. I recommend adding a specific case study project to your Portfolio Studio that demonstrates your expertise in ${userDomain}.`;
  }
  if (intent === "general_help") {
    return `I am your GLIDE Career Copilot. I can use your configured skill gaps, recommendations, learning roadmap, and source-labelled market context for ${targetCareer}. What would you like to focus on today?`;
  }
  if (intent === "greeting")
    return `Hello! I'm ready to help you optimize your path toward becoming a ${targetCareer}. How can I assist you today?`;
  return GENERIC_FALLBACK;
}
