import { useState } from "react";
import { motion } from "framer-motion";
import { Briefcase, Code, Eye, EyeOff, Plus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { BrowserItemsNotice } from "../../features/portfolio/BrowserItemsNotice";
import { PublicSiteCard } from "../../features/portfolio/PublicSiteCard";
import { SampleItems } from "../../features/portfolio/SampleItems";
import { usePortfolio } from "../../features/portfolio/usePortfolio";
import type { PortfolioProject } from "../../lib/api/services/portfolioService";

/** Share of the recommended details that are filled in, averaged over saved items. */
function calculateCompleteness(projects: PortfolioProject[]): number {
  if (!projects.length) return 0;
  const checks = projects.flatMap((project) => [
    Boolean(project.description),
    (project.content?.length ?? 0) > 50,
    project.skills.length > 0,
    Boolean(project.outcomes),
    project.isPublic,
  ]);
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function Portfolio() {
  const navigate = useNavigate();
  const { accountId, portfolio, isLoading, error, createProject } = usePortfolio();
  const [createError, setCreateError] = useState<string | null>(null);
  const projects = portfolio?.projects ?? [];
  const completeness = calculateCompleteness(projects);

  const handleCreateNew = async () => {
    setCreateError(null);
    try {
      const project = await createProject.mutateAsync({ title: "Untitled item" });
      navigate(`/portfolio/edit?id=${project.id}`);
    } catch (reason) {
      setCreateError(reason instanceof Error ? reason.message : "The item could not be created.");
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto min-h-full relative z-0">
      {/* Background Depth */}
      <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-primary/5 blur-[120px] rounded-full pointer-events-none -z-10" />

      <header className="mb-10 flex flex-col md:flex-row justify-between items-end gap-6">
        <div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
          >
            <Briefcase className="w-3.5 h-3.5" /> PORTFOLIO STUDIO
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
          >
            Your Portfolio
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground max-w-xl text-sm"
          >
            Manage your projects and case studies, then publish the ones you choose on your public portfolio
            page.
          </motion.p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/portfolio/preview"
            className="px-4 py-2 bg-muted text-foreground border border-border rounded-xl text-sm font-medium hover:bg-muted/80 transition-colors flex items-center gap-2"
          >
            <Eye className="w-4 h-4" /> Preview Site
          </Link>
          <button
            onClick={() => void handleCreateNew()}
            disabled={!portfolio || createProject.isPending}
            className="disabled:opacity-60 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-bold hover:bg-primary/90 transition-colors flex items-center gap-2 shadow-sm shadow-primary/20"
          >
            <Plus className="w-4 h-4" /> New Item
          </button>
        </div>
      </header>

      {(error || createError) && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error || createError}
        </div>
      )}
      {portfolio && (
        <BrowserItemsNotice key={accountId} accountId={accountId} createProject={createProject} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Left Col: Projects */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-8 flex flex-col gap-6"
        >
          {isLoading && <p className="text-sm text-muted-foreground">Loading your portfolio…</p>}
          {portfolio && !projects.length && <SampleItems />}
          {projects.map((project) => (
            <div
              key={project.id}
              className="level-3 rounded-2xl p-6 border border-border hover:border-border/80 transition-colors relative group"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h2 className="text-xl font-bold">{project.title}</h2>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold tracking-widest uppercase rounded ${
                        project.isPublic
                          ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                          : "bg-muted text-muted-foreground border border-border"
                      }`}
                    >
                      {project.isPublic ? "Included" : "Draft"}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{project.description}</p>
                </div>
                {project.repositoryUrl && (
                  <a
                    href={project.repositoryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open the repository for ${project.title}`}
                    className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg bg-background border border-border hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                  >
                    <Code className="w-4 h-4" />
                  </a>
                )}
              </div>

              <div className="flex flex-wrap gap-2 mb-6">
                {project.skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 text-xs font-semibold rounded-md bg-muted text-muted-foreground border border-border"
                  >
                    {skill}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-border">
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  {project.isPublic ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {project.isPublic ? "Shown on your public page" : "Private draft"}
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 transition-opacity">
                  <button
                    onClick={() => navigate(`/portfolio/edit?id=${project.id}`)}
                    className="text-xs font-semibold text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg hover:bg-muted transition-colors"
                  >
                    Edit Item
                  </button>
                </div>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Right Col: Site Settings */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-4 flex flex-col gap-6"
        >
          {/* Readiness Indicator */}
          <div className="level-3 rounded-[2rem] p-6 border border-border">
            <h2 className="text-sm font-bold tracking-widest text-muted-foreground mb-4 uppercase flex items-center gap-2">
              <Briefcase className="w-4 h-4" /> Portfolio Readiness
            </h2>
            <div className="flex items-end gap-2 mb-2">
              <div className="text-4xl font-black">{completeness}%</div>
            </div>
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden mb-4">
              <div
                className="h-full bg-primary rounded-full transition-all duration-1000"
                style={{ width: `${completeness}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Based on how many of your items have a description, details, skills, outcomes and are included.
            </p>
          </div>

          {portfolio && <PublicSiteCard key={portfolio.slug} portfolio={portfolio} />}
        </motion.div>
      </div>
    </div>
  );
}
