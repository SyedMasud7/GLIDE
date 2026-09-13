export type MessageRole = 'user' | 'assistant';

export interface CopilotMessage {
  id: string;
  role: MessageRole;
  content: string; // May contain specific tokens like [CARD:TARGET_CAREER] or [CARD:LEARNING_SPRINT]
  timestamp: number;
}

export interface CopilotState {
  messages: CopilotMessage[];
}

export function loadCopilotState(accountId: string): CopilotState {
  try {
    const saved = localStorage.getItem(`glide_copilot_${accountId}`);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error("Failed to load copilot state", e);
  }
  return { messages: [] };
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

// A highly constrained, deterministic demo responder
export async function simulateCopilotResponse(
  prompt: string, 
  userDomain: string, 
  targetCareer: string
): Promise<CopilotMessage> {
  const p = prompt.toLowerCase();
  
  // Artificial delay to simulate network/LLM generation latency
  await new Promise(resolve => setTimeout(resolve, 1200 + Math.random() * 800));

  let content = "I can help with that. Could you provide a bit more detail about what you're trying to achieve?";
  
  // Keyword matching
  if (p.includes("skill gap") || p.includes("analyze") || p.includes("missing")) {
    content = `Based on your profile in ${userDomain}, you are missing some critical hard requirements for ${targetCareer} based on the last 30 days of market postings:\n\n` +
      `- **Core Subject Competency** (Required in 94% of roles)\n` +
      `- **Domain Specific Tools** (Required in 78% of roles)\n` +
      `- **Advanced Strategy** (Required in 65% of roles)\n\n` +
      `The local demand is *Stable*, but competition is high. Should I generate a targeted learning sprint to close these gaps?`;
  } 
  else if (p.includes("learning sprint") || p.includes("roadmap") || p.includes("sprint")) {
    content = `I've generated a targeted 2-week learning sprint designed to close your critical skill gaps specifically for ${targetCareer} roles.\n\n[CARD:LEARNING_SPRINT]`;
  }
  else if (p.includes("career") || p.includes("compare") || p.includes("vector") || p.includes("next move")) {
    content = `I've processed your latest profile data against the current market. Your highest probability vector is ${targetCareer}, but alternative roles in ${userDomain} are also trending. How would you like to proceed?\n\n[CARD:TARGET_CAREER]`;
  }
  else if (p.includes("resume") || p.includes("portfolio")) {
    content = `To optimize your portfolio and resume for ${targetCareer} roles, you should highlight quantifiable achievements. I recommend adding a specific case study project to your Portfolio Studio that demonstrates your expertise in ${userDomain}.`;
  }
  else if (p.includes("goal") || p.includes("help") || p.includes("what can you do")) {
    content = `I am your GLIDE Career Copilot. I have access to your skill matrix and market intelligence engine. I can analyze your skill gaps, suggest learning sprints, review your portfolio, or help you understand your career match. What would you like to focus on today?`;
  }
  else if (p.includes("hello") || p.includes("hi") || p.includes("hey")) {
    content = `Hello! I'm ready to help you optimize your path toward becoming a ${targetCareer}. How can I assist you today?`;
  }

  // Prepend simulated disclaimer internally (or just keep it clean)
  // content = "[Market Data Simulated] " + content;

  return {
    id: generateId(),
    role: 'assistant',
    content,
    timestamp: Date.now()
  };
}
