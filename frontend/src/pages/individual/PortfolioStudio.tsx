import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Globe, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { readPublicRepository } from "../../features/portfolio/githubImport";
import { usePortfolio } from "../../features/portfolio/usePortfolio";
import { careerService } from "../../lib/api/services/careerService";
import type { PortfolioProjectInput } from "../../lib/api/services/portfolioService";
import type { UserProfile } from "../../lib/auth";
import { useAuth } from "../../lib/useAuth";

export function PortfolioStudio() {
  const { profile } = useAuth();
  const userProfile = profile as UserProfile;
  const navigate = useNavigate();
  const { createProject } = usePortfolio();
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [repositoryAddress, setRepositoryAddress] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Save the prepared item as a private draft, then open it for review. */
  const createDraft = async (prepare: () => Promise<PortfolioProjectInput & { title: string }>) => {
    setError(null);
    setIsBusy(true);
    try {
      const project = await createProject.mutateAsync(await prepare());
      navigate(`/portfolio/edit?id=${project.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The project could not be created.");
      setIsBusy(false);
    }
  };

  const prepareBlueprint = async () => {
    if (!userProfile.targetCareer) throw new Error("Set a target career first, so GLIDE can find your gaps.");
    const [recommendation] = await careerService.getProjectTemplates({
      targetCareer: userProfile.targetCareer,
      careerDomain: userProfile.careerDomain || "",
      skills: userProfile.skills || [],
    });
    if (!recommendation) throw new Error("There is no project recommendation for your current profile.");
    return {
      title: recommendation.title,
      description: recommendation.description?.slice(0, 1000),
      category: "Project blueprint",
      skills: recommendation.relatedSkills ?? [],
    };
  };

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto min-h-full">
      <header className="mb-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-bold tracking-widest border border-primary/20 mb-6 uppercase"
        >
          <Sparkles className="w-4 h-4" /> Project Studio
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-4xl md:text-5xl font-black mb-4"
        >
          Start a New Project
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground max-w-xl mx-auto"
        >
          Start from one of your public repositories, or from a project that GLIDE recommends for your skill
          gaps. Both are saved as private drafts for you to review.
        </motion.p>
      </header>

      {error && (
        <p
          role="alert"
          className="max-w-4xl mx-auto rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto mt-12">
        <motion.button
          onClick={() => setIsImportOpen(true)}
          disabled={isBusy}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="level-3 p-8 rounded-[2rem] border border-border hover:border-primary/50 text-left transition-all group flex flex-col h-[300px]"
        >
          <div className="w-16 h-16 rounded-2xl bg-foreground text-background flex items-center justify-center mb-6 shadow-lg">
            <Globe className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-3">Import Repository</h2>
          <p className="text-muted-foreground text-sm flex-1">
            Enter the address of a public GitHub repository. GLIDE reads its description and languages. No
            GitHub sign-in is needed and private repositories are never read.
          </p>
          <div className="flex items-center gap-2 text-primary font-bold text-sm mt-4 group-hover:translate-x-2 transition-transform">
            Import from GitHub <ChevronRight className="w-4 h-4" />
          </div>
        </motion.button>

        <motion.button
          onClick={() => void createDraft(prepareBlueprint)}
          disabled={isBusy}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="level-3 p-8 rounded-[2rem] border border-primary/30 bg-primary/5 hover:bg-primary/10 text-left transition-all group flex flex-col h-[300px] shadow-[0_0_40px_rgba(47,82,116,0.1)] relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-48 h-48 bg-primary/20 blur-[50px] rounded-full pointer-events-none" />

          <div className="w-16 h-16 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center mb-6 shadow-lg relative z-10">
            <Sparkles className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-3 relative z-10">Generate Blueprint</h2>
          <p className="text-primary/80 text-sm flex-1 relative z-10">
            GLIDE takes the first project recommended for your{" "}
            <strong>{userProfile.targetCareer || "target career"}</strong> gaps and saves it as a plan for you
            to build and showcase.
          </p>
          <div className="flex items-center gap-2 text-primary font-bold text-sm mt-4 group-hover:translate-x-2 transition-transform relative z-10">
            Create Blueprint <ChevronRight className="w-4 h-4" />
          </div>
        </motion.button>
      </div>

      {isImportOpen && (
        <form
          className="level-3 max-w-4xl mx-auto mt-6 p-6 rounded-2xl border border-border flex flex-col sm:flex-row sm:items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void createDraft(() => readPublicRepository(repositoryAddress));
          }}
        >
          <label className="flex-1 text-sm font-medium">
            Public repository address
            <input
              autoFocus
              required
              value={repositoryAddress}
              onChange={(event) => setRepositoryAddress(event.target.value)}
              placeholder="https://github.com/owner/name"
              className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm font-normal"
            />
          </label>
          <button
            type="submit"
            disabled={isBusy}
            className="px-5 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-bold disabled:opacity-60"
          >
            {isBusy ? "Importing…" : "Import as draft"}
          </button>
        </form>
      )}
    </div>
  );
}
