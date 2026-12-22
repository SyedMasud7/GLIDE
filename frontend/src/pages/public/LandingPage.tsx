import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  FileText,
  Sparkles,
  Layers,
  Zap,
  LineChart,
  CheckCircle2,
  Briefcase,
} from "lucide-react";
import { LiveStatusTicker } from "../../components/LiveStatusTicker";
import { CinematicEnvironment } from "../../components/effects/CinematicEnvironment";
import { RevealUp, ScaleReveal, StaggerContainer, StaggerItem } from "../../components/motion/Reveal";
import { IntelligenceCenterpiece, StorySection } from "../../features/landing/LandingWidgets";
import { useAuth } from "../../lib/useAuth";

export function LandingPage() {
  const { individualSession, organisationSession, activePortal } = useAuth();
  const isAuthenticated = individualSession.isAuthenticated || organisationSession.isAuthenticated;
  const portalLink = activePortal === "organisation" ? "/organisation-portal" : "/dashboard";

  return (
    <div className="min-h-screen bg-transparent text-foreground flex flex-col font-sans relative overflow-hidden">
      <CinematicEnvironment />

      <header className="px-6 py-6 lg:px-8 flex items-center justify-between z-50 bg-background/50 backdrop-blur-md border-b border-border sticky top-0">
        <div className="font-bold text-xl tracking-tighter flex items-center gap-3">
          <motion.span
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 10 }}
            className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center relative border border-primary/20"
          >
            <span className="w-2.5 h-2.5 bg-primary rounded-full relative z-10" />
            <motion.span
              animate={{ scale: [1, 1.5, 1], opacity: [0.6, 0, 0.6] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-0 bg-primary/20 rounded-full"
            />
          </motion.span>
          GLIDE
        </div>
        <div className="hidden md:block">
          <LiveStatusTicker />
        </div>
        <nav className="flex items-center gap-6 text-sm font-medium">
          <a
            href="#architecture"
            className="text-muted-foreground hover:text-foreground transition-colors hidden md:block"
          >
            Architecture
          </a>
          <a
            href="#engine"
            className="text-muted-foreground hover:text-foreground transition-colors hidden md:block"
          >
            Engine
          </a>
          {isAuthenticated ? (
            <Link
              to={portalLink}
              className="h-9 px-5 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-300"
            >
              My Progress
            </Link>
          ) : (
            <Link
              to="/login"
              className="h-9 px-5 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-300"
            >
              Launch Workspace
            </Link>
          )}
        </nav>
      </header>

      <main className="flex-1 flex flex-col items-center relative z-0">
        {/* HERO SECTION */}
        <div className="container px-4 md:px-6 flex flex-col lg:flex-row items-center justify-between gap-12 pt-24 pb-32 max-w-[1400px]">
          {/* LEFT: Copy */}
          <StaggerContainer className="flex-1 text-left max-w-2xl relative z-10" staggerChildren={0.1}>
            <StaggerItem>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/20 bg-primary/5 text-xs font-semibold uppercase text-primary mb-8">
                <Sparkles className="w-3.5 h-3.5" />
                Explainable Career Intelligence
              </div>
            </StaggerItem>

            <StaggerItem>
              <h1 className="text-6xl md:text-[5.5rem] font-bold tracking-tighter mb-8 leading-[1.05]">
                The Next Era of <br /> Career Intelligence.
              </h1>
            </StaggerItem>

            <StaggerItem>
              <p className="text-xl text-muted-foreground mb-10 max-w-xl font-light leading-relaxed">
                GLIDE reads your skills, compares them with career requirements and reference market signals,
                and shows the next steps toward your next opportunity.
              </p>
            </StaggerItem>

            <StaggerItem>
              <div className="flex flex-col sm:flex-row gap-4">
                {isAuthenticated ? (
                  <Link
                    to={portalLink}
                    className="group h-14 px-8 inline-flex items-center justify-center rounded-xl bg-foreground text-background font-medium hover:bg-foreground/90 transition-all duration-300 gap-3"
                  >
                    View My Progress
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    className="group h-14 px-8 inline-flex items-center justify-center rounded-xl bg-foreground text-background font-medium hover:bg-foreground/90 transition-all duration-300 gap-3"
                  >
                    Initialize Profile
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() =>
                    document.getElementById("architecture")?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="h-14 px-8 inline-flex items-center justify-center rounded-xl level-2 hover:bg-muted transition-all duration-300"
                >
                  View Architecture
                </button>
              </div>
            </StaggerItem>
          </StaggerContainer>

          {/* RIGHT: Visual Centerpiece */}
          <ScaleReveal
            delay={0.4}
            className="flex-1 w-full relative min-h-[600px] flex items-center justify-center"
          >
            <IntelligenceCenterpiece />
          </ScaleReveal>
        </div>

        {/* PRODUCT STORYTELLING (Vertical) */}
        <div id="architecture" className="w-full py-32 container max-w-5xl px-6 space-y-40 relative">
          <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-gradient-to-b from-transparent via-border to-transparent -translate-x-1/2 hidden md:block" />

          <StorySection
            num="01"
            title="Career Intelligence."
            desc="GLIDE parses your resume, academic background, and interests with a transparent, rule-based language pipeline to build a clear map of your capabilities."
            align="left"
            icon={<FileText className="w-6 h-6" />}
          />

          <StorySection
            num="02"
            title="Skill Intelligence."
            desc="We construct a multi-dimensional skill matrix. See where you stand, which proficiencies you have shown, and which skills your target career still needs."
            align="right"
            icon={<Layers className="w-6 h-6" />}
          />

          <StorySection
            num="03"
            title="Market Intelligence."
            desc="Explore market intelligence by city. See reference signals for which skills are trending and where demand is clustering, with every source labelled."
            align="left"
            icon={<Zap className="w-6 h-6" />}
          />

          <StorySection
            num="04"
            title="Forecast Section."
            desc="Statistical trend estimates look a few months ahead from reference history, so you can plan which skills to build next."
            align="right"
            icon={<LineChart className="w-6 h-6" />}
          />

          <StorySection
            num="05"
            title="Recommendations."
            desc="Personalized action plans cut through the noise. Get precise, high-impact recommendations for certifications, side projects, and skills to focus on right now."
            align="left"
            icon={<CheckCircle2 className="w-6 h-6" />}
          />

          <StorySection
            num="06"
            title="Portfolio Studio."
            desc="Turn your projects and skills into a portfolio page. Choose what to include, publish it when you are ready, and share the link."
            align="right"
            icon={<Briefcase className="w-6 h-6" />}
          />
        </div>

        {/* FINAL CTA */}
        <div className="w-full max-w-4xl mx-auto px-6 py-32 text-center">
          <RevealUp>
            <h2 className="text-4xl md:text-5xl font-bold mb-6 tracking-tight">Ready to map your future?</h2>
            <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto font-light leading-relaxed">
              Join the platform that turns career ambiguity into a clear, actionable roadmap.
            </p>
            {isAuthenticated ? (
              <Link
                to={portalLink}
                className="group h-14 px-10 inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all duration-300 gap-3 text-lg"
              >
                View My Progress
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="group h-14 px-10 inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all duration-300 gap-3 text-lg"
              >
                Launch Workspace
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            )}
          </RevealUp>
        </div>
      </main>
    </div>
  );
}
