import { motion, AnimatePresence } from "framer-motion";
import { Play, RotateCcw, TrendingUp, Save, X, Check, Trash2 } from "lucide-react";
import { useState, useEffect } from "react";
import { CursorGlow } from "../../components/effects/CursorGlow";
import { DataParticles } from "../../components/effects/DataParticles";
import { useAuth } from "../../lib/useAuth";

import {
  simulatorService,
  type SimulatorOptions,
  type SimulatorResult,
  type SimulatorScenario,
} from "../../lib/api/services/simulatorService";
import { skillService } from "../../lib/api/services/skillService";
import { formatPercent, formatScore } from "../../lib/format";

type SimulatorState = {
  targetCareer: string;
  horizonMonths: number;
  experienceMonths: number;
  hypotheticalSkills: string[];
  hypotheticalSkillLevels: Record<string, string>;
};

/** The last run is always kept under this name, so nothing is lost on leaving the page. */
const LATEST_RUN = "Latest run";
const LEVELS = ["beginner", "intermediate", "proficient", "advanced", "expert"];
const RATING_COLOR: Record<string, string> = {
  none: "text-muted-foreground",
  comfortable: "text-emerald-600",
  demanding: "text-amber-600",
  unrealistic: "text-red-600",
};

const inputsOf = (scenario: SimulatorScenario): SimulatorState => ({
  targetCareer: scenario.targetCareer,
  horizonMonths: scenario.horizonMonths,
  experienceMonths: scenario.experienceMonths,
  hypotheticalSkills: scenario.hypotheticalSkills,
  hypotheticalSkillLevels: scenario.hypotheticalSkillLevels,
});

export function CareerSimulator() {
  const { individualProfile, updateIndividualProfile } = useAuth();
  const defaultTarget = individualProfile?.targetCareer || "";

  const [isRunning, setIsRunning] = useState(false);
  const [simulationResult, setSimulationResult] = useState<null | SimulatorResult>(null);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const [options, setOptions] = useState<SimulatorOptions | null>(null);
  const [savedScenarios, setSavedScenarios] = useState<SimulatorScenario[]>([]);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [selectedSkill, setSelectedSkill] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("proficient");
  const [scenarioName, setScenarioName] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const [isApplied, setIsApplied] = useState(false);
  // Inputs that belong to the result on screen, to show when it is out of date.
  const [resultInputs, setResultInputs] = useState<SimulatorState | null>(null);

  const [simulatorState, setSimulatorState] = useState<SimulatorState>({
    targetCareer: defaultTarget,
    horizonMonths: 6,
    experienceMonths: 0,
    hypotheticalSkills: [],
    hypotheticalSkillLevels: {},
  });

  const loadOptions = async (career: string) => {
    try {
      setOptions(await simulatorService.getOptions(career));
      setOptionsError(null);
    } catch (reason) {
      setOptionsError(reason instanceof Error ? reason.message : "Simulator options unavailable");
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([simulatorService.getOptions(), simulatorService.listScenarios()])
      .then(([loadedOptions, scenarios]) => {
        if (cancelled) return;
        setOptions(loadedOptions);
        setSavedScenarios(scenarios);
        const latest = scenarios.find((item) => item.name === LATEST_RUN);
        if (latest?.result) {
          setSimulatorState(inputsOf(latest));
          setSimulationResult(latest.result);
          if (latest.targetCareer !== loadedOptions.targetCareer) void loadOptions(latest.targetCareer);
        } else {
          setSimulatorState((current) => ({
            ...current,
            targetCareer: loadedOptions.targetCareer || current.targetCareer,
          }));
        }
        setOptionsError(null);
      })
      .catch((reason) => {
        if (!cancelled)
          setOptionsError(reason instanceof Error ? reason.message : "Simulator options unavailable");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAddSkill = () => {
    const skill = selectedSkill.trim();
    if (skill && !simulatorState.hypotheticalSkills.includes(skill)) {
      setSimulatorState((prev) => ({
        ...prev,
        hypotheticalSkills: [...prev.hypotheticalSkills, skill],
        hypotheticalSkillLevels: { ...prev.hypotheticalSkillLevels, [skill]: selectedLevel },
      }));
      setSelectedSkill("");
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setSimulatorState((prev) => ({
      ...prev,
      hypotheticalSkills: prev.hypotheticalSkills.filter((s) => s !== skill),
      hypotheticalSkillLevels: Object.fromEntries(
        Object.entries(prev.hypotheticalSkillLevels).filter(([name]) => name !== skill),
      ),
    }));
  };

  /** The server calculates the result and stores it together with the inputs. */
  const storeScenario = async (name: string, inputs: SimulatorState = simulatorState) => {
    const saved = await simulatorService.saveScenario({ name, ...inputs });
    setSavedScenarios((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
    return saved;
  };

  const runSimulation = async () => {
    setIsRunning(true);
    setIsSaved(false);
    setIsApplied(false);
    setSimulationError(null);
    try {
      const saved = await storeScenario(LATEST_RUN);
      setSimulationResult(saved.result);
      setResultInputs(simulatorState);
    } catch (reason) {
      setSimulationError(reason instanceof Error ? reason.message : "Simulation unavailable");
    } finally {
      setIsRunning(false);
    }
  };

  const saveScenario = async () => {
    if (!scenarioName.trim() || !simulatorState.targetCareer) return;
    try {
      const saved = await storeScenario(scenarioName.trim());
      setSimulationResult(saved.result);
      setResultInputs(simulatorState);
      setIsSaved(true);
    } catch (reason) {
      setSimulationError(reason instanceof Error ? reason.message : "Unable to save scenario");
    }
  };

  const loadScenario = (scenario: SimulatorScenario) => {
    const inputs = inputsOf(scenario);
    setSimulatorState(inputs);
    setScenarioName(scenario.name === LATEST_RUN ? "" : scenario.name);
    setSimulationResult(scenario.result);
    setResultInputs(inputs);
    setIsSaved(false);
    void loadOptions(scenario.targetCareer);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const changeCareer = (targetCareer: string) => {
    setSimulatorState((current) => ({ ...current, targetCareer }));
    void loadOptions(targetCareer);
  };

  /** For skills the person has really learned since: adds them to the profile. */
  const applyToProfile = async () => {
    if (!simulationResult) return;
    const names = simulationResult.addressedSkills.filter(
      (name) => !simulationResult.preservedSkills.includes(name),
    );
    if (
      !window.confirm(
        `Only do this for skills you have really learned.\n\nAdd to your profile: ${names
          .map((name) => `${name} (${simulationResult.hypotheticalSkillLevels[name]})`)
          .join(", ")}?`,
      )
    )
      return;
    try {
      for (const name of names) {
        const level = simulationResult.hypotheticalSkillLevels[name];
        const record = individualProfile?.skillRecords?.find((item) => item.name === name);
        await (record ? skillService.setLevel(record.id, level) : skillService.addByName(name, level));
      }
      await updateIndividualProfile({});
      await loadOptions(simulatorState.targetCareer);
      setIsApplied(true);
    } catch (reason) {
      setSimulationError(reason instanceof Error ? reason.message : "Your profile could not be updated");
    }
  };

  const deleteScenario = async (id: string) => {
    try {
      await simulatorService.deleteScenario(id);
      setSavedScenarios((current) => current.filter((item) => item.id !== id));
    } catch (reason) {
      setSimulationError(reason instanceof Error ? reason.message : "Unable to delete scenario");
    }
  };

  const selectableSkills = (options?.skills || []).filter(
    (skill) =>
      skill.currentLevel?.toLowerCase() !== "expert" &&
      !simulatorState.hypotheticalSkills.includes(skill.name),
  );
  const neededSkills = selectableSkills.filter((skill) => skill.targetRequirement);
  const otherSkills = selectableSkills.filter((skill) => !skill.targetRequirement);
  const skillLabel = (skill: SimulatorOptions["skills"][number]) =>
    `${skill.name}${skill.currentLevel ? ` · now ${skill.currentLevel}` : skill.evidencePresent ? " · level not set" : ""}`;
  const isOutdated =
    simulationResult !== null &&
    resultInputs !== null &&
    JSON.stringify(resultInputs) !== JSON.stringify(simulatorState);

  return (
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto min-h-full relative z-0">
      {/* Background Depth */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-primary/5 blur-[120px] rounded-full pointer-events-none -z-10" />

      <header className="mb-10">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
        >
          <TrendingUp className="w-3.5 h-3.5" /> WHAT-IF ENGINE
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
        >
          Career Simulator
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground max-w-xl text-sm"
        >
          Try new skills, work experience or another career, and see how your readiness would change. Every
          run is saved to your account.
        </motion.p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Left Side: Parameters */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-5 flex flex-col gap-6"
        >
          <div className="level-3 rounded-2xl p-6 relative overflow-hidden border border-border">
            <h2 className="text-sm font-bold tracking-widest text-muted-foreground mb-6 uppercase flex items-center gap-2">
              Hypothesis Parameters
            </h2>

            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-xs font-semibold text-foreground/80">Add From Skill Taxonomy</label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-stretch">
                  <select
                    value={selectedSkill}
                    onChange={(e) => setSelectedSkill(e.target.value)}
                    className="min-w-0 w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-primary/50"
                  >
                    <option value="">Select a hypothetical skill</option>
                    <optgroup label={`Needed for ${simulatorState.targetCareer || "this career"}`}>
                      {neededSkills.map((skill) => (
                        <option key={skill.id} value={skill.name}>
                          {skillLabel(skill)}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Other skills">
                      {otherSkills.map((skill) => (
                        <option key={skill.id} value={skill.name}>
                          {skillLabel(skill)}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddSkill}
                    disabled={!selectedSkill}
                    aria-label="Add selected hypothetical skill"
                    title="Add selected hypothetical skill"
                    className="w-full min-w-16 whitespace-nowrap px-4 py-2 bg-muted text-foreground border border-border rounded-xl text-sm font-medium hover:bg-muted/80 disabled:opacity-50 sm:w-auto"
                  >
                    Add
                  </button>
                </div>
                {selectedSkill && (
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">Hypothetical proficiency</label>
                    <select
                      value={selectedLevel}
                      onChange={(e) => setSelectedLevel(e.target.value)}
                      className="bg-background border border-border rounded-lg px-2 py-1 text-xs"
                    >
                      {LEVELS.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {options && (
                  <p className="text-xs text-muted-foreground">
                    Skills your career needs come first. A lower level than you already have changes nothing.
                  </p>
                )}
                {optionsError && <p className="text-xs text-red-600">{optionsError}</p>}
                <div className="flex flex-wrap gap-2 pt-2">
                  <AnimatePresence>
                    {simulatorState.hypotheticalSkills.map((skill) => (
                      <motion.span
                        key={skill}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="px-3 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full border border-primary/20 flex items-center gap-1"
                      >
                        {skill}
                        <span className="text-primary/70">
                          ({simulatorState.hypotheticalSkillLevels[skill] || "working"})
                        </span>
                        <button
                          aria-label={`Remove ${skill} from the scenario`}
                          onClick={() => handleRemoveSkill(skill)}
                          className="hover:text-primary/70"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </motion.span>
                    ))}
                    {simulatorState.hypotheticalSkills.length === 0 && (
                      <span className="text-xs text-muted-foreground/60 italic">
                        No hypothetical skills added yet.
                      </span>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-semibold text-foreground/80">Target Role</label>
                <select
                  aria-label="Target role"
                  value={simulatorState.targetCareer}
                  onChange={(e) => changeCareer(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/50"
                >
                  {(options?.careers.length ? options.careers : [defaultTarget]).map((career) => (
                    <option key={career}>{career}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-semibold text-foreground/80">
                  Work or internship in this role
                </label>
                <select
                  aria-label="Work or internship"
                  value={simulatorState.experienceMonths}
                  onChange={(e) =>
                    setSimulatorState((prev) => ({ ...prev, experienceMonths: Number(e.target.value) }))
                  }
                  className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/50"
                >
                  {[0, 1, 2, 3, 6, 12, 24].map((months) => (
                    <option key={months} value={months}>
                      {months === 0 ? "No added experience" : `${months} month${months === 1 ? "" : "s"}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-semibold text-foreground/80">Time Horizon</label>
                <select
                  aria-label="Time horizon"
                  value={simulatorState.horizonMonths}
                  onChange={(e) =>
                    setSimulatorState((prev) => ({ ...prev, horizonMonths: parseInt(e.target.value, 10) }))
                  }
                  className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/50"
                >
                  {[3, 6, 12, 24].map((months) => (
                    <option key={months} value={months}>
                      {months} months
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">
                  Used to work out how many hours a week the learning would take.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-background/50 p-4 text-xs text-muted-foreground">
                <div className="font-semibold text-foreground mb-2">Scenario assumptions</div>
                <div>Baseline: {simulatorState.targetCareer || "your selected target career"}</div>
                <div>Duration: {simulatorState.horizonMonths} months</div>
                <div>
                  Hypothetical changes:{" "}
                  {simulatorState.hypotheticalSkills.length
                    ? simulatorState.hypotheticalSkills.join(", ")
                    : "none"}
                </div>
                <div>
                  Work or internship:{" "}
                  {simulatorState.experienceMonths ? `${simulatorState.experienceMonths} months` : "none"}
                </div>
                <div className="mt-2">
                  These inputs never change your profile unless you choose to add them.
                </div>
              </div>
            </div>

            <button
              onClick={runSimulation}
              disabled={isRunning || !simulatorState.targetCareer}
              className={`w-full mt-8 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                isRunning
                  ? "bg-muted text-muted-foreground cursor-not-allowed"
                  : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_20px_rgba(47,82,116,0.3)]"
              }`}
            >
              {isRunning ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground animate-spin" />
                  Calculating…
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" /> Run Simulation
                </>
              )}
            </button>
          </div>
        </motion.div>

        {/* Right Side: Simulation Results */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-7"
        >
          <div className="level-3 rounded-[2rem] p-8 h-full min-h-[500px] flex flex-col relative overflow-hidden border border-border">
            <CursorGlow />
            <DataParticles count={isRunning ? 30 : 10} />

            <h2 className="text-sm font-bold tracking-widest text-muted-foreground mb-8 uppercase flex items-center gap-2 relative z-10">
              Projection Engine
            </h2>

            {!simulationResult && !isRunning && (
              <div className="flex-1 flex flex-col items-center justify-center text-center relative z-10 opacity-50">
                <div className="w-20 h-20 bg-muted rounded-2xl flex items-center justify-center mb-6 border border-border">
                  <Play className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-bold mb-2">Ready to Simulate</h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Adjust your hypothetical skills and target horizon, then run the simulation to see projected
                  outcomes.
                </p>
              </div>
            )}

            {isRunning && (
              <div className="flex-1 flex flex-col items-center justify-center relative z-10">
                <div className="w-24 h-24 relative mb-6">
                  <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
                  <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center text-primary font-mono font-bold text-xs">
                    CALC
                  </div>
                </div>
                <h3 className="text-xl font-bold animate-pulse">Running deterministic scenario...</h3>
              </div>
            )}

            {simulationResult && !isRunning && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex-1 flex flex-col relative z-10"
              >
                <div className="flex items-center justify-between mb-8 pb-8 border-b border-border">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-bold tracking-widest uppercase mb-3 border border-amber-500/20">
                      <TrendingUp className="w-3 h-3" /> Simulation / Estimate
                    </div>
                    {isOutdated && (
                      <p className="mb-2 text-xs font-semibold text-amber-700" role="status">
                        You changed the inputs. Run again to update this result.
                      </p>
                    )}
                    <h3 className="text-3xl font-bold text-foreground mb-2">
                      Scenario: <span className="text-primary">{simulationResult.targetCareer}</span>
                    </h3>
                    <p className="text-muted-foreground">
                      Baseline readiness {formatPercent(simulationResult.baselineReadiness)} →{" "}
                      {formatPercent(simulationResult.projectedReadiness)} over{" "}
                      {simulationResult.horizonMonths} months.
                    </p>
                  </div>
                  <div className="w-24 h-24 rounded-full bg-primary/10 border-4 border-primary flex items-center justify-center shrink-0">
                    <span className="text-2xl font-bold font-mono text-primary">
                      {formatPercent(simulationResult.projectedReadiness)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="p-5 bg-card border border-border rounded-2xl">
                    <div className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-2">
                      Readiness Change
                    </div>
                    <div
                      className={`text-3xl font-black ${simulationResult.readinessImprovement >= 0 ? "text-emerald-500" : "text-red-500"}`}
                    >
                      {simulationResult.readinessImprovement >= 0 ? "+" : ""}
                      {formatPercent(simulationResult.readinessImprovement)}
                    </div>
                  </div>
                  <div className="p-5 bg-card border border-border rounded-2xl">
                    <div className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-2">
                      Study time
                    </div>
                    <div
                      className={`text-3xl font-black ${RATING_COLOR[simulationResult.studyPlan.rating] ?? "text-foreground"}`}
                    >
                      {formatScore(simulationResult.studyPlan.hoursPerWeek, 1)} h/week
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      About {simulationResult.studyPlan.totalHours} hours.{" "}
                      {simulationResult.studyPlan.message}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 mb-8 text-sm text-muted-foreground">
                  <p>
                    Career fit:{" "}
                    <span className="text-foreground font-semibold">
                      {formatPercent(simulationResult.careerFit.scenario)}
                    </span>{" "}
                    ({simulationResult.careerFit.change >= 0 ? "+" : ""}
                    {formatScore(simulationResult.careerFit.change)} points)
                  </p>
                  <p>
                    Missing required skills closed:{" "}
                    <span className="text-foreground font-semibold">
                      {simulationResult.evidenceGapReduction}
                    </span>
                  </p>
                  <p>
                    Skills addressed:{" "}
                    <span className="text-foreground font-semibold">
                      {simulationResult.addressedSkills.length
                        ? simulationResult.addressedSkills
                            .map(
                              (skill) =>
                                `${skill} (${simulationResult.hypotheticalSkillLevels[skill] || "working"})`,
                            )
                            .join(", ")
                        : "None"}
                    </span>
                  </p>
                  {simulationResult.preservedSkills.length > 0 && (
                    <p>
                      Existing evidence preserved:{" "}
                      <span className="text-foreground font-semibold">
                        {simulationResult.preservedSkills.join(", ")}
                      </span>
                    </p>
                  )}
                  {simulationResult.impactExplanation.length > 0 && (
                    <div>
                      <div className="text-foreground font-semibold mb-1">Scenario impact</div>
                      <ul className="list-disc pl-5 space-y-1">
                        {simulationResult.impactExplanation.map((explanation) => (
                          <li key={explanation}>{explanation}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div>
                    <div className="text-foreground font-semibold mb-1">Remaining skill gaps</div>
                    {simulationResult.remainingSkillGaps.length ? (
                      <ul className="list-disc pl-5 space-y-1">
                        {simulationResult.remainingSkillGaps.slice(0, 5).map((gap) => (
                          <li key={gap.skill}>
                            {gap.skill} · {gap.rationale}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>No remaining configured gaps.</p>
                    )}
                  </div>
                  <div>
                    <div className="text-foreground font-semibold mb-1">Assumptions</div>
                    <ul className="list-disc pl-5 space-y-1">
                      {simulationResult.assumptions.map((assumption) => (
                        <li key={assumption}>{assumption}</li>
                      ))}
                    </ul>
                  </div>
                  <p>{simulationResult.compensation.message}</p>
                  <p className="text-xs">{simulationResult.methodology}</p>
                </div>

                {simulationResult.addressedSkills.length > simulationResult.preservedSkills.length && (
                  <button
                    type="button"
                    onClick={() => void applyToProfile()}
                    disabled={isApplied || isOutdated}
                    className="mb-4 w-full py-2.5 rounded-xl border border-primary/30 text-primary text-sm font-semibold hover:bg-primary/5 disabled:opacity-60"
                  >
                    {isApplied ? "Added to your profile" : "I have learned these: add to my profile"}
                  </button>
                )}
                <div className="mt-auto flex flex-wrap gap-4">
                  <div className="flex-1 min-w-64 flex gap-2">
                    <input
                      value={scenarioName}
                      onChange={(e) => {
                        setScenarioName(e.target.value);
                        setIsSaved(false);
                      }}
                      placeholder="Name this scenario"
                      className="min-w-0 flex-1 px-3 py-3 bg-background border border-border rounded-xl text-sm"
                    />
                    <button
                      onClick={saveScenario}
                      disabled={!scenarioName.trim()}
                      className="px-4 py-3 bg-foreground text-background rounded-xl font-bold hover:bg-foreground/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isSaved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}{" "}
                      {isSaved ? "Saved" : "Save"}
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      setSimulationResult(null);
                      setIsSaved(false);
                      setScenarioName("");
                      setSimulatorState((current) => ({
                        ...current,
                        hypotheticalSkills: [],
                        hypotheticalSkillLevels: {},
                        horizonMonths: 6,
                        experienceMonths: 0,
                      }));
                    }}
                    className="px-6 py-3 bg-muted text-foreground rounded-xl font-bold hover:bg-muted/80 transition-colors flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Reset
                  </button>
                </div>
              </motion.div>
            )}

            {simulationError && !isRunning && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 relative z-10">
                {simulationError}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      <section className="mt-8 level-3 rounded-2xl p-6 ">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-sm font-bold tracking-widest text-muted-foreground uppercase">
              Saved Scenarios
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Your last run and the scenarios you named, with their results. Compare them here at any time.
            </p>
          </div>
        </div>
        {savedScenarios.length === 0 ? (
          <p className="text-sm text-muted-foreground">No saved scenarios yet.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {savedScenarios.map((scenario) => (
              <div
                key={scenario.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/50 p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-semibold truncate">{scenario.name}</div>
                  {scenario.result && (
                    <div className="text-sm font-semibold text-primary">
                      {formatPercent(scenario.result.baselineReadiness, 0)} →{" "}
                      {formatPercent(scenario.result.projectedReadiness, 0)} readiness
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground">
                    {scenario.targetCareer} · {scenario.horizonMonths} months ·{" "}
                    {scenario.hypotheticalSkills.join(", ") || "no added skills"}
                    {scenario.experienceMonths > 0 && ` · ${scenario.experienceMonths} months of work`}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => loadScenario(scenario)}
                    className="px-3 py-1.5 rounded-lg bg-muted text-xs font-semibold"
                  >
                    Load
                  </button>
                  <button
                    onClick={() => void deleteScenario(scenario.id)}
                    aria-label={`Delete ${scenario.name}`}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
