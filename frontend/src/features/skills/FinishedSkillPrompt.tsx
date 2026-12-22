import { useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { SKILL_LEVELS, skillService } from "../../lib/api/services/skillService";
import { useAuth } from "../../lib/useAuth";

/** Shown after learning is finished: only the person can say how strong the skill now is. */
export function FinishedSkillPrompt({ skill, onClose }: { skill: string; onClose: () => void }) {
  const { individualProfile, updateIndividualProfile } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const record = individualProfile?.skillRecords?.find(
    (item) => item.name.toLowerCase() === skill.toLowerCase(),
  );

  const save = async (level: string) => {
    setSaving(true);
    setError(null);
    try {
      await (record ? skillService.setLevel(record.id, level) : skillService.addByName(skill, level));
      await updateIndividualProfile({});
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The skill could not be saved. Try again.");
      setSaving(false);
    }
  };

  return (
    <section
      aria-label={`Set your ${skill} level`}
      className="mb-6 level-3 rounded-2xl p-5 flex flex-wrap items-center gap-3 border border-primary/20 bg-primary/5"
    >
      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
      <p className="flex-1 min-w-60 text-sm">
        <strong>You finished {skill}.</strong> How strong are you now? Your answer goes into your profile and
        updates your readiness.
      </p>
      <div className="flex flex-wrap gap-2">
        {SKILL_LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            disabled={saving}
            onClick={() => void save(level)}
            className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-60"
          >
            {level}
          </button>
        ))}
      </div>
      <button type="button" aria-label="Not now" onClick={onClose} className="p-1.5 text-muted-foreground">
        <X className="w-4 h-4" />
      </button>
      {error && (
        <p role="alert" className="w-full text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
