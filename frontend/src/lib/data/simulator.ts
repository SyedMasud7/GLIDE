export interface SimulatorState {
  targetCareer: string;
  horizonMonths: number;
  hypotheticalSkills: string[];
}

export interface SimulatorResult {
  title: string;
  matchScore: number;
  salaryDelta: string;
  timeToReady: string;
  details: string;
}

const STORAGE_KEY_PREFIX = "glide_simulator_";

export function loadSimulatorState(accountId: string, defaultDomain: string, defaultTarget: string): SimulatorState {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${accountId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.targetCareer && typeof parsed.horizonMonths === 'number' && Array.isArray(parsed.hypotheticalSkills)) {
        return parsed as SimulatorState;
      }
    }
  } catch (e) {
    console.warn("Failed to load simulator state", e);
  }
  
  return {
    targetCareer: defaultTarget !== "Undecided" ? defaultTarget : (defaultDomain === "Technology" ? "Senior Full Stack Engineer" : "Senior Role"),
    horizonMonths: 6,
    hypotheticalSkills: []
  };
}

export function saveSimulatorState(accountId: string, state: SimulatorState): void {
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${accountId}`, JSON.stringify(state));
  } catch (e) {
    console.warn("Failed to save simulator state", e);
  }
}

export function runCareerSimulation(state: SimulatorState): SimulatorResult {
  // Deterministic calculation for demo purposes
  const baseScore = 65;
  const skillBoost = state.hypotheticalSkills.length * 8; // Each skill adds 8%
  const horizonBoost = state.horizonMonths > 6 ? 5 : 0; // Longer horizon adds a bit of confidence
  
  const rawScore = baseScore + skillBoost + horizonBoost;
  const matchScore = Math.min(rawScore, 98); // Cap at 98%
  
  // Calculate salary delta
  const salaryIncrease = state.hypotheticalSkills.length * 15000 + (state.horizonMonths * 1000);
  const salaryDelta = `+$${(salaryIncrease / 1000).toFixed(0)}k`;
  
  // Time to ready string
  const timeToReady = `${state.horizonMonths} ${state.horizonMonths === 1 ? 'Month' : 'Months'}`;

  let details = `Based on your current trajectory, acquiring ${state.hypotheticalSkills.length > 0 ? state.hypotheticalSkills.length : 'more'} key skills will position you strongly.`;
  if (state.hypotheticalSkills.length > 2) {
    details = `Adding these ${state.hypotheticalSkills.length} skills significantly elevates your profile for the ${state.targetCareer} path.`;
  }

  return {
    title: state.targetCareer,
    matchScore,
    salaryDelta,
    timeToReady,
    details
  };
}
