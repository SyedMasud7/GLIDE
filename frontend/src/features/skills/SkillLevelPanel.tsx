import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus, SlidersHorizontal, X } from "lucide-react";
import { skillService, SKILL_LEVELS } from "../../lib/api/services/skillService";
import { simulatorService } from "../../lib/api/services/simulatorService";
import { useAuth } from "../../lib/useAuth";

const FIELD =
  "min-w-0 px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50";

/** Lets the person record their own level for each skill, and add or remove skills. */
export function SkillLevelPanel() {
  const { individualProfile, updateIndividualProfile } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newSkill, setNewSkill] = useState("");
  const [newLevel, setNewLevel] = useState("");
  const { data: options } = useQuery({
    queryKey: ["skill-options", individualProfile?.id, individualProfile?.targetCareer],
    queryFn: () => simulatorService.getOptions(),
    retry: false,
  });

  const records = individualProfile?.skillRecords ?? [];
  const recorded = new Set(records.map((item) => item.name));
  const available = (options?.skills ?? []).filter((item) => !recorded.has(item.name));
  const needed = available.filter((item) => item.targetRequirement);
  const others = available.filter((item) => !item.targetRequirement);
  const unset = records.filter((item) => !item.level).length;

  const run = async (key: string, action: () => Promise<unknown>) => {
    setBusy(key);
    setError(null);
    try {
      await action();
      await updateIndividualProfile({});
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your skills could not be saved. Try again.");
      return false;
    } finally {
      setBusy(null);
    }
  };

  const addSkill = async () => {
    if (await run("new", () => skillService.add(newSkill, newLevel || null))) {
      setNewSkill("");
      setNewLevel("");
    }
  };

  return (
    <section
      id="skill-levels"
      aria-labelledby="skill-levels-title"
      className="level-3 rounded-[2rem] p-6 md:p-8 my-6 lg:my-8 scroll-mt-24"
    >
      <h2 id="skill-levels-title" className="text-lg font-bold flex items-center gap-2 mb-1">
        <SlidersHorizontal className="w-5 h-5 text-primary" /> Your skill levels
      </h2>
      <p className="text-sm text-muted-foreground mb-6 max-w-2xl">
        {unset > 0
          ? `Choose a level for ${unset === 1 ? "1 skill" : `${unset} skills`}. A resume shows that you have a skill, not how strong it is, so only you can set this.`
          : "Change a level whenever you improve. Your match and readiness update straight away."}
      </p>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {records.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-2 rounded-xl border border-border bg-background/50 p-3"
          >
            <span className="flex-1 min-w-0 text-sm font-medium break-words">{item.name}</span>
            <select
              aria-label={`Level for ${item.name}`}
              value={SKILL_LEVELS.find((level) => level.toLowerCase() === item.level?.toLowerCase()) ?? ""}
              disabled={busy !== null}
              onChange={(event) =>
                void run(item.id, () => skillService.setLevel(item.id, event.target.value || null))
              }
              className={FIELD}
            >
              <option value="">Set level</option>
              {SKILL_LEVELS.map((level) => (
                <option key={level}>{level}</option>
              ))}
            </select>
            <button
              type="button"
              aria-label={`Remove ${item.name}`}
              disabled={busy !== null}
              onClick={() => void run(item.id, () => skillService.remove(item.id))}
              className="p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-50"
            >
              {busy === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <select
          aria-label="Skill to add"
          value={newSkill}
          onChange={(event) => setNewSkill(event.target.value)}
          className={`${FIELD} w-full sm:w-72`}
        >
          <option value="">Add a skill you have</option>
          <optgroup label="Needed for your target career">
            {needed.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="All other skills">
            {others.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </optgroup>
        </select>
        <select
          aria-label="Level of the new skill"
          value={newLevel}
          onChange={(event) => setNewLevel(event.target.value)}
          className={FIELD}
        >
          <option value="">Set level</option>
          {SKILL_LEVELS.map((level) => (
            <option key={level}>{level}</option>
          ))}
        </select>
        <button
          type="button"
          disabled={!newSkill || busy !== null}
          onClick={() => void addSkill()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {busy === "new" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Add
          skill
        </button>
      </div>
    </section>
  );
}
