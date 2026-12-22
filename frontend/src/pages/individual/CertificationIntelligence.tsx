import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Award,
  ShieldCheck,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  X,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "../../lib/useAuth";
import { careerService } from "../../lib/api/services/careerService";
import { ChooseTargetCareer } from "../../components/ChooseTargetCareer";
import { formatPercent } from "../../lib/format";
import type { Certification } from "../../types/domain";

const toCard = (item: Certification) => ({
  ...item,
  title: item.name,
  matchScore: item.relevance || 0,
  impact:
    (item.relevance || 0) >= 70 ? "Strong fit" : (item.relevance || 0) >= 50 ? "Good fit" : "Consider later",
  cost: item.price === 0 ? "Free" : item.price ? `${item.currency} ${item.price}` : "See provider for price",
  timeEstimate: item.duration,
  why: item.reason || `Related skills: ${item.skills.join(", ") || "Profile evidence"}`,
  status: !item.status || item.status === "recommended" ? "highly-recommended" : item.status,
});

export function CertificationIntelligence() {
  const { individualProfile } = useAuth();
  const domain = individualProfile?.careerDomain || "";
  const targetCareer = individualProfile?.targetCareer || "";

  const [state, setState] = useState<{ certifications: any[] }>({ certifications: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!targetCareer) {
      return;
    }
    careerService
      .getCertifications({ targetCareer, careerDomain: domain, skills: individualProfile?.skills || [] })
      .then((items) => setState({ certifications: items.map(toCard) }))
      .catch((reason) =>
        setError(reason instanceof Error ? reason.message : "Certification recommendations unavailable"),
      )
      .finally(() => setIsLoading(false));
  }, [domain, targetCareer, individualProfile?.skills]);

  if (!targetCareer)
    return (
      <ChooseTargetCareer message="Certification recommendations are tied to your authenticated target career." />
    );

  const handleUpdateStatus = async (certId: string, status: string) => {
    try {
      const updated = await careerService.updateCertificationStatus(
        certId,
        status === "highly-recommended" ? "recommended" : status,
      );
      setState((prev) => ({
        certifications: prev.certifications.map((cert) =>
          cert.id === certId
            ? { ...cert, status: updated.status === "recommended" ? "highly-recommended" : updated.status }
            : cert,
        ),
      }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update recommendation");
    }
  };

  const handleReset = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await Promise.all(
        state.certifications
          .filter((cert) => cert.status === "dismissed")
          .map((cert) => careerService.updateCertificationStatus(cert.id, "recommended")),
      );
      const items = await careerService.getCertifications({
        targetCareer,
        careerDomain: domain,
        skills: individualProfile?.skills || [],
      });
      setState({ certifications: items.map(toCard) });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to reset recommendations");
    } finally {
      setIsLoading(false);
    }
  };

  const visibleCerts = state.certifications.filter((c) => c.status !== "dismissed");

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto min-h-full relative z-0">
      {/* Background Depth */}
      <div className="absolute top-1/4 left-0 w-[500px] h-[500px] bg-primary/5 blur-[120px] rounded-full pointer-events-none -z-10" />

      <header className="mb-10 flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
          >
            <ShieldCheck className="w-3.5 h-3.5" /> CERTIFICATION RECOMMENDATIONS
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
          >
            Certification Intelligence
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground max-w-xl text-sm"
          >
            Official certifications for {targetCareer}, ranked for you. The fit score combines how relevant
            each one is, which of your skill gaps it covers, and whether its level suits you now. Check price
            and availability on the provider's page.
          </motion.p>
        </div>

        {!isLoading && state.certifications.length > 0 && visibleCerts.length === 0 && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium border border-border rounded-lg bg-card hover:bg-muted transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> Reset Recommendations
          </motion.button>
        )}
      </header>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
          <p className="text-sm font-medium">Analyzing certifications for {targetCareer}...</p>
          <p className="text-xs opacity-60 mt-1">
            Official-source metadata; current availability requires provider verification
          </p>
        </div>
      ) : visibleCerts.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-20 text-center border border-border border-dashed rounded-3xl bg-card/50"
        >
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Award className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-bold mb-2">No active recommendations</h3>
          <p className="text-muted-foreground text-sm max-w-md">
            {error ||
              (state.certifications.length > 0
                ? `You have dismissed all certification recommendations for ${targetCareer}. Check back later or reset your preferences.`
                : `GLIDE has no official-provider certification mapped to your current ${targetCareer} skill gaps yet.`)}
          </p>
        </motion.div>
      ) : (
        <>
          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {visibleCerts.map((cert) => (
                <motion.div
                  layout
                  key={cert.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                  className={`level-3 rounded-[2rem] p-6 border relative overflow-hidden flex flex-col
                  ${cert.status === "highly-recommended" ? "border-primary/50 bg-primary/5 shadow-[0_0_30px_rgba(47,82,116,0.1)]" : "border-border bg-card"}
                `}
                >
                  {cert.status === "highly-recommended" && (
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 blur-[40px] rounded-full pointer-events-none" />
                  )}

                  <div className="flex justify-between items-start mb-6 relative z-10">
                    <div className="w-12 h-12 rounded-xl bg-background border border-border flex items-center justify-center shrink-0 shadow-sm">
                      <Award
                        className={`w-6 h-6 ${cert.status === "highly-recommended" ? "text-primary" : "text-foreground"}`}
                      />
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="flex flex-col items-end">
                        <span className="text-2xl font-black font-mono tracking-tighter">
                          {formatPercent(cert.matchScore, 0)}
                        </span>
                        <span className="text-[9px] font-bold tracking-widest text-muted-foreground uppercase">
                          Fit for you
                        </span>
                      </div>

                      <div className="flex flex-col gap-1 -mt-1 -mr-2">
                        <button
                          onClick={() => handleUpdateStatus(cert.id, "dismissed")}
                          className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                          title="Dismiss recommendation"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4 relative z-10">
                    <div className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-1">
                      {cert.provider}
                    </div>
                    <h2 className="text-lg font-bold leading-tight">{cert.title}</h2>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-6 relative z-10">
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md border ${
                        cert.matchScore >= 50
                          ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                          : "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      {cert.impact}
                    </span>
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-muted text-muted-foreground border border-border">
                      {cert.level}
                    </span>
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-muted text-muted-foreground border border-border">
                      {cert.cost}
                    </span>
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-muted text-muted-foreground border border-border">
                      {cert.verified
                        ? "LIVE VERIFIED"
                        : cert.officialUrl
                          ? "OFFICIAL SOURCE LINKED"
                          : "REFERENCE CATALOG"}
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-background border border-border mb-6 flex-1 relative z-10 shadow-sm">
                    <div className="text-[10px] font-bold tracking-widest text-primary uppercase mb-2">
                      Why this matters
                    </div>
                    <p className="text-sm text-foreground/80 leading-relaxed">{cert.why}</p>
                    {cert.prerequisites?.[0] && (
                      <p className="text-xs text-muted-foreground mt-2">{cert.prerequisites[0]}</p>
                    )}
                    <p className="text-[11px] text-muted-foreground mt-3">
                      {cert.verified
                        ? "Current verification evidence is recorded."
                        : cert.officialUrl
                          ? "Official source available; current availability is not live-verified."
                          : "Reference catalog entry; no official source URL is available."}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 relative z-10 mt-auto">
                    <button
                      onClick={() =>
                        handleUpdateStatus(cert.id, cert.status === "saved" ? "highly-recommended" : "saved")
                      }
                      className={`p-3 rounded-xl border flex items-center justify-center transition-colors ${
                        cert.status === "saved"
                          ? "bg-primary/10 border-primary/30 text-primary"
                          : "bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                      }`}
                      title={cert.status === "saved" ? "Unsave" : "Save"}
                    >
                      {cert.status === "saved" ? (
                        <BookmarkCheck className="w-5 h-5" />
                      ) : (
                        <Bookmark className="w-5 h-5" />
                      )}
                    </button>
                    {cert.officialUrl && (
                      <a
                        href={cert.officialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`flex-1 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-sm
                    ${
                      cert.status === "highly-recommended" || cert.status === "saved"
                        ? "bg-primary text-primary-foreground hover:bg-primary/90"
                        : "bg-foreground text-background hover:bg-foreground/90"
                    }
                  `}
                      >
                        {cert.verified ? "View Official Source" : "Verify Official Source"}{" "}
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}
    </div>
  );
}
