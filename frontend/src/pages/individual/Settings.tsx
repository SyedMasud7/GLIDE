import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { careerService } from "../../lib/api/services/careerService";
import { useAuth } from "../../lib/useAuth";
import type { UserProfile } from "../../lib/auth";
import { Save, User, BookOpen, Compass, Briefcase, MapPin, Check, AlertCircle } from "lucide-react";
import { DOMAINS } from "../../lib/data/taxonomy";

export function Settings() {
  const { profile, updateIndividualProfile } = useAuth();
  const userProfile = profile as UserProfile;

  const [formData, setFormData] = useState({
    name: userProfile.name || "",
    major: userProfile.major || "",
    headline: userProfile.headline || "",
    phone: userProfile.phone || "",
    location: userProfile.location || "",
    careerDomain: userProfile.careerDomain || "",
    targetCareer: userProfile.targetCareer || "",
    interests: userProfile.interests?.join(", ") || "",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Suggestions only; the field still accepts other wording such as "Software Engineer".
  const { data: careers } = useQuery({
    queryKey: ["careers", profile?.id],
    queryFn: () => careerService.getCareerRecommendations({ skills: [] }),
    retry: false,
  });

  const handleSave = async () => {
    setError(null);
    setIsSaving(true);
    try {
      await updateIndividualProfile({
        name: formData.name,
        major: formData.major,
        headline: formData.headline,
        phone: formData.phone,
        location: formData.location,
        careerDomain: formData.careerDomain,
        targetCareer: formData.targetCareer,
        interests: formData.interests
          .split(",")
          .map((i) => i.trim())
          .filter(Boolean),
      });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Failed to save profile changes.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Profile & Settings</h1>
        <p className="text-muted-foreground">Manage your personal intelligence profile and career goals.</p>
      </motion.div>

      <div className="grid gap-8">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 rounded-2xl border border-border bg-card/40 backdrop-blur-sm"
        >
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border/50">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <User className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold">Personal Details</h2>
          </div>

          <div className="space-y-4 max-w-xl">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Headline</label>
              <input
                type="text"
                value={formData.headline}
                onChange={(e) => setFormData({ ...formData, headline: e.target.value })}
                placeholder="e.g. Civil engineering student"
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium flex items-center gap-2">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                Location
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g. Bengaluru"
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-6 rounded-2xl border border-border bg-card/40 backdrop-blur-sm"
        >
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border/50">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Compass className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold">Career Goals & Education</h2>
          </div>

          <div className="space-y-6 max-w-xl">
            <div className="space-y-1.5">
              <label className="text-sm font-medium flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-muted-foreground" />
                Current Major / Degree
              </label>
              <input
                type="text"
                value={formData.major}
                onChange={(e) => setFormData({ ...formData, major: e.target.value })}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium flex items-center gap-2">
                <Compass className="w-4 h-4 text-muted-foreground" />
                Career Domain
              </label>
              <select
                value={formData.careerDomain}
                onChange={(e) => setFormData({ ...formData, careerDomain: e.target.value })}
                className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 appearance-none"
              >
                <option value="">Select Domain</option>
                {DOMAINS.concat(
                  formData.careerDomain && !DOMAINS.includes(formData.careerDomain)
                    ? [formData.careerDomain]
                    : [],
                ).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-muted-foreground" />
                Target Role
              </label>
              <input
                type="text"
                value={formData.targetCareer}
                onChange={(e) => setFormData({ ...formData, targetCareer: e.target.value })}
                placeholder="e.g. Civil Engineer"
                list="available-careers"
                className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <datalist id="available-careers">
                {careers?.map((career) => (
                  <option key={career.id} value={career.role} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Alternative Interests (Comma separated)</label>
              <textarea
                value={formData.interests}
                onChange={(e) => setFormData({ ...formData, interests: e.target.value })}
                className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[100px] resize-none"
              />
            </div>
          </div>
        </motion.section>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex justify-end pt-4"
        >
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="h-12 px-8 rounded-xl bg-primary text-primary-foreground font-medium flex items-center gap-2 hover:bg-primary/90 transition-all disabled:opacity-50"
          >
            {isSaving ? (
              <div className="h-5 w-5 rounded-full border-2 border-background/20 border-t-background animate-spin" />
            ) : isSaved ? (
              <>
                <Check className="w-5 h-5" /> Saved
              </>
            ) : (
              <>
                <Save className="w-5 h-5" /> Save Changes
              </>
            )}
          </button>
        </motion.div>
      </div>
    </div>
  );
}
