import { useState } from "react";
import { motion } from "framer-motion";
import { InstitutionSetupPanel } from "../../features/institution/InstitutionSetupPanel";
import { useAuth } from "../../lib/useAuth";
import { Save, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

export function OrgSettings() {
  const { organisationProfile, updateOrganisationProfile } = useAuth();

  const [name, setName] = useState(organisationProfile?.name || "");
  const [type, setType] = useState(organisationProfile?.type || "Business");
  const [industry, setIndustry] = useState(organisationProfile?.industry || "");
  const [size, setSize] = useState(organisationProfile?.size || "");
  const [location, setLocation] = useState(organisationProfile?.location || "");
  const [goalsStr, setGoalsStr] = useState(organisationProfile?.goals?.join(", ") || "");

  const isInstitution = type === "Institution";

  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);
    setSaved(false);

    // Validation
    if (!name.trim()) {
      setError("Organisation Name is required.");
      return;
    }
    if (!industry.trim()) {
      setError("Industry is required.");
      return;
    }
    if (!location.trim()) {
      setError("Location is required.");
      return;
    }

    setIsSaving(true);

    try {
      const goals = goalsStr
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await updateOrganisationProfile({
        name: name.trim(),
        type: type as any,
        industry: industry.trim(),
        // Institutions enter their student numbers with their programmes.
        ...(isInstitution ? {} : { size: size.trim() }),
        location: location.trim(),
        goals,
      });

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Failed to save changes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto w-full">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          {isInstitution ? "College Settings" : "Organisation Settings"}
        </h1>
        <p className="text-muted-foreground max-w-2xl">
          {isInstitution
            ? "Your college, its programmes, student numbers and placement results. Every college page uses these details."
            : "Manage your business or employer profile. These details power your intelligence dashboards and recommendations."}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="p-6 md:p-8 rounded-2xl level-3 shadow-sm"
      >
        <div className="space-y-6 max-w-xl">
          <div>
            <label htmlFor="org-name" className="block text-sm font-semibold mb-1.5 text-foreground">
              Organisation Name <span className="text-red-500">*</span>
            </label>
            <input
              id="org-name"
              type="text"
              className={`w-full px-3 py-2 bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-colors ${error && !name.trim() ? "border-red-300 bg-red-50" : "border-border"}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSaving}
              placeholder="e.g. Acme Corp"
            />
          </div>

          <div>
            <label htmlFor="org-type" className="block text-sm font-semibold mb-1.5 text-foreground">
              Organisation Type
            </label>
            <select
              id="org-type"
              className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
              value={type}
              onChange={(e) => setType(e.target.value as any)}
              disabled={isSaving}
            >
              <option value="Business">Business</option>
              <option value="Employer">Employer</option>
              <option value="Institution">Institution</option>
            </select>
          </div>

          <div>
            <label htmlFor="org-industry" className="block text-sm font-semibold mb-1.5 text-foreground">
              Industry <span className="text-red-500">*</span>
            </label>
            <input
              id="org-industry"
              type="text"
              className={`w-full px-3 py-2 bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-colors ${error && !industry.trim() ? "border-red-300 bg-red-50" : "border-border"}`}
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              disabled={isSaving}
              placeholder="e.g. Technology, Healthcare, Finance"
            />
          </div>

          {!isInstitution && (
            <div>
              <label htmlFor="org-size" className="block text-sm font-semibold mb-1.5 text-foreground">
                Company Size
              </label>
              <input
                id="org-size"
                type="text"
                className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                disabled={isSaving}
                placeholder="e.g. 50-200 employees"
              />
            </div>
          )}

          <div>
            <label htmlFor="org-location" className="block text-sm font-semibold mb-1.5 text-foreground">
              Location <span className="text-red-500">*</span>
            </label>
            <input
              id="org-location"
              type="text"
              className={`w-full px-3 py-2 bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-colors ${error && !location.trim() ? "border-red-300 bg-red-50" : "border-border"}`}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              disabled={isSaving}
              placeholder="City, e.g. Bengaluru"
            />
          </div>

          <div>
            <label htmlFor="org-goals" className="block text-sm font-semibold mb-1.5 text-foreground">
              Goals (comma separated)
            </label>
            <input
              id="org-goals"
              type="text"
              className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
              value={goalsStr}
              onChange={(e) => setGoalsStr(e.target.value)}
              disabled={isSaving}
              placeholder={
                isInstitution ? "e.g. Improve student readiness" : "e.g. Hiring, Talent Pipeline, Upskilling"
              }
            />
            <p className="text-xs text-muted-foreground mt-1.5">Separate multiple goals with commas.</p>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}

          <div className="pt-6 border-t border-border flex items-center gap-4">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="h-11 px-6 rounded-xl bg-primary text-primary-foreground font-medium flex items-center gap-2 hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-70 disabled:cursor-not-allowed transition-all shadow-sm"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" /> Save Profile
                </>
              )}
            </button>
            {saved && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-sm text-emerald-600 font-medium flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" /> Profile updated successfully
              </motion.span>
            )}
          </div>
        </div>
      </motion.div>
      {organisationProfile?.type === "Institution" && (
        <div className="mt-8 space-y-8">
          <InstitutionSetupPanel />
        </div>
      )}
    </div>
  );
}
