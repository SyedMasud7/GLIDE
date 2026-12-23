import { motion, AnimatePresence } from "framer-motion";
import { Zap, Layers, ChevronRight, Target, CheckCircle2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { DataParticles } from "../../components/effects/DataParticles";
import { useAuth } from "../../lib/useAuth";
import type { UserProfile } from "../../lib/auth";
import { careerService, levelToPercent } from "../../lib/api/services/careerService";
import { ChooseTargetCareer } from "../../components/ChooseTargetCareer";
import { formatPercent } from "../../lib/format";
import { SkillLevelPanel } from "../../features/skills/SkillLevelPanel";

// Layout templates for nodes
const NODE_TEMPLATES = [
  { id: "s1", x: 45, y: 30, level: 95, size: "lg", connectsTo: ["s2", "s3", "s6", "s4"] },
  { id: "s2", x: 25, y: 45, level: 85, size: "md", connectsTo: ["s1", "s3", "s8"] },
  { id: "s3", x: 70, y: 45, level: 75, size: "md", connectsTo: ["s1", "s2", "s4", "s7"] },
  { id: "s4", x: 35, y: 70, level: 90, size: "sm", connectsTo: ["s1", "s3", "s5"] },
  { id: "s5", x: 65, y: 75, level: 70, size: "sm", connectsTo: ["s4", "s1"] },
  { id: "s6", x: 50, y: 85, level: 60, size: "sm", connectsTo: ["s1"] },
  { id: "s7", x: 85, y: 70, level: 30, size: "sm", connectsTo: ["s3"] },
  { id: "s8", x: 15, y: 75, level: 45, size: "sm", connectsTo: ["s2"] },
];

export function SkillIntelligence() {
  const { profile } = useAuth();
  const userProfile = profile as UserProfile;
  const targetRole = userProfile.targetCareer || "Undecided";
  const domainSkills = userProfile.skills || [];
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [gaps, setGaps] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    if (!userProfile.targetCareer) {
      return;
    }
    careerService
      .getSkillGaps({
        targetCareer: userProfile.targetCareer,
        careerDomain: userProfile.careerDomain,
        skills: userProfile.skills || [],
      })
      .then((items) => {
        setGaps(items);
        setLoaded(true);
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Skill gap data unavailable"));
  }, [userProfile.targetCareer, userProfile.careerDomain, userProfile.skills]);

  const { data: measured } = useQuery({
    queryKey: ["skill-strength", userProfile.id, userProfile.skillLevels],
    queryFn: () => careerService.getSkillStrengths(),
    retry: false,
  });

  if (!userProfile.targetCareer)
    return <ChooseTargetCareer message="Skill gaps are measured against one authenticated target career." />;

  // Skills recorded on the profile, and target requirements with no evidence yet
  // Strongest first; between equal levels, skills the target career needs come first.
  const neededSkills = new Set(gaps.map((gap) => gap.skill));
  const measuredSkills = new Map(measured?.map((item) => [item.skill, item]));
  const strengths = domainSkills
    .map((skill) => {
      const level = userProfile.skillLevels?.[skill];
      const strength = measuredSkills.get(skill);
      return {
        skill,
        level,
        // The chosen level alone is shown until the evidence has loaded.
        percent: Math.round((level && strength?.percent) || levelToPercent(level)),
        evidence: level ? [level, ...(strength?.evidence ?? [])] : (strength?.evidence ?? []),
        needed: neededSkills.has(skill),
      };
    })
    .sort((a, b) => b.percent - a.percent || Number(b.needed) - Number(a.needed));
  // Setting levels comes first for as long as one is missing.
  const hasUnsetLevels = strengths.some((item) => !item.level);
  const openGaps = gaps.filter((gap) => gap.gap > 0);
  const gapNodes = openGaps
    .filter((gap) => !domainSkills.includes(gap.skill))
    .map((gap) => ({ label: gap.skill, level: 0, recorded: false, isGap: true, needed: true }));
  const skillNodes = strengths.map((item) => ({
    label: item.skill,
    level: item.percent,
    recorded: Boolean(item.level),
    isGap: false,
    needed: item.needed,
  }));
  const visibleSkills = skillNodes.slice(0, Math.max(4, NODE_TEMPLATES.length - gapNodes.length));

  // Map real skills onto the layout templates; unused positions stay empty
  const SKILL_NODES = [...visibleSkills, ...gapNodes].slice(0, NODE_TEMPLATES.length).map((node, i) => ({
    ...NODE_TEMPLATES[i],
    ...node,
    // Core: needed for the target career. Other: skills beyond it.
    type: node.isGap ? "gap" : node.needed ? "core" : "other",
  }));

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto min-h-full relative z-0">
      {/* Background Depth */}
      <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-primary/5 blur-[120px] rounded-full pointer-events-none -z-10" />

      <header className="mb-10 flex flex-col md:flex-row justify-between items-end gap-6">
        <div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
          >
            <Layers className="w-3.5 h-3.5" /> SKILL GRAPH
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
          >
            Skill Intelligence
          </motion.h1>
        </div>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground max-w-md text-sm md:text-right"
        >
          Your parsed capabilities mapped into a multi-dimensional graph, revealing adjacencies and targeted
          growth vectors.
        </motion.p>
      </header>

      {hasUnsetLevels && <SkillLevelPanel />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Interactive Constellation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, type: "spring" }}
          className="lg:col-span-8 level-3 rounded-[2rem] p-1 relative min-h-[600px] flex flex-col overflow-hidden border border-border"
        >
          <div className="absolute top-6 left-6 z-20 flex items-center gap-3">
            <h2 className="text-sm font-semibold tracking-wide text-foreground uppercase flex items-center gap-2">
              Matrix Architecture
            </h2>
          </div>

          <div className="absolute top-6 right-6 z-20 flex gap-2">
            <LegendBadge color="bg-primary" label="Core" />
            <LegendBadge color="bg-emerald-500" label="Other" />
            <LegendBadge color="bg-amber-500" label="Gap" />
          </div>

          <div className="flex-1 relative bg-muted/20 rounded-[1.8rem] overflow-hidden flex items-center justify-center m-1">
            <DataParticles count={25} />

            {/* Ambient glow in center of the graph */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-primary/5 blur-[80px] rounded-full pointer-events-none" />

            {/* Graph Container */}
            <div className="relative w-full h-full max-w-3xl max-h-[550px] mx-auto">
              {/* Connecting Lines SVG */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none z-0"
                style={{ overflow: "visible" }}
              >
                {SKILL_NODES.map((node) =>
                  node.connectsTo.map((targetId) => {
                    const target = SKILL_NODES.find((n) => n.id === targetId);
                    if (!target) return null;

                    const isHovered = hoveredNode === node.id || hoveredNode === target.id;
                    const isDimmed = hoveredNode !== null && !isHovered;

                    // Using a softer border color and giving active lines a subtle glow by duplicating the line
                    return (
                      <g key={`${node.id}-${target.id}`}>
                        {isHovered && (
                          <motion.line
                            x1={`${node.x}%`}
                            y1={`${node.y}%`}
                            x2={`${target.x}%`}
                            y2={`${target.y}%`}
                            stroke="var(--primary)"
                            strokeWidth={6}
                            strokeOpacity={0.15}
                            style={{ filter: "blur(4px)" }}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                          />
                        )}
                        <motion.line
                          x1={`${node.x}%`}
                          y1={`${node.y}%`}
                          x2={`${target.x}%`}
                          y2={`${target.y}%`}
                          stroke={isHovered ? "var(--primary)" : "var(--border)"}
                          strokeWidth={isHovered ? 2 : 1}
                          strokeDasharray={isHovered ? "0" : "4 6"}
                          animate={{ opacity: isDimmed ? 0.1 : isHovered ? 1 : 0.4 }}
                          transition={{ duration: 0.3 }}
                        />
                      </g>
                    );
                  }),
                )}
              </svg>

              {/* Nodes */}
              {SKILL_NODES.map((node, i) => {
                const isHovered = hoveredNode === node.id;
                const isConnected = hoveredNode
                  ? SKILL_NODES.find((n) => n.id === hoveredNode)?.connectsTo.includes(node.id) ||
                    node.connectsTo.includes(hoveredNode)
                  : false;
                const isActive = hoveredNode === null || isHovered || isConnected;

                return (
                  <ConstellationNode
                    key={node.id}
                    {...node}
                    delay={0.3 + i * 0.1}
                    isActive={isActive}
                    isHovered={isHovered}
                    onHover={() => setHoveredNode(node.id)}
                    onLeave={() => setHoveredNode(null)}
                  />
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Proficiency Details */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-4 space-y-6 flex flex-col"
        >
          <div className="level-3 rounded-[2rem] p-8 flex-1 relative overflow-hidden border border-border">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-8">
              <Zap className="w-5 h-5 text-primary" /> Core Strengths
            </h2>
            <div className="space-y-6">
              {error && <p className="text-sm text-muted-foreground">{error}</p>}
              {!strengths.length && (
                <p className="text-sm text-muted-foreground">
                  No skills yet. Upload a resume, or add your skills below.
                </p>
              )}
              {strengths.slice(0, 5).map((item, index) => (
                <ProficiencyBar
                  key={item.skill}
                  label={item.skill}
                  value={item.level ? item.percent : null}
                  evidence={item.evidence}
                  delay={0.4 + index * 0.1}
                />
              ))}
              {strengths.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Each value starts from the level you chose. Projects, resume mentions, work and certificates
                  move it up within that level.
                </p>
              )}
            </div>
          </div>

          <div className="level-3 rounded-[2rem] p-8 relative overflow-hidden border border-amber-500/20 bg-amber-500/5">
            <div className="relative z-10">
              <h2 className="text-lg font-bold flex items-center gap-2 mb-2">
                <Target className="w-5 h-5 text-amber-500" /> Critical Gaps
              </h2>
              <p className="text-xs text-muted-foreground mb-6">Target: {targetRole}</p>

              <div className="space-y-3">
                {openGaps.slice(0, 2).map((gap) => (
                  <div
                    key={gap.skill}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-card border border-border hover:bg-muted/50 transition-colors"
                  >
                    <span className="font-medium text-sm">{gap.skill}</span>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-amber-500 border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 rounded-full">
                      {gap.importance}
                    </span>
                  </div>
                ))}
                {!error && !openGaps.length && (
                  <p className="text-sm text-muted-foreground">
                    {loaded ? "No open skill gaps for this target career." : "Loading skill gaps…"}
                  </p>
                )}
              </div>

              <button
                onClick={() => navigate("/roadmap")}
                className="w-full mt-8 flex items-center justify-center gap-2 py-3 bg-foreground text-background rounded-xl font-medium hover:bg-foreground/90 transition-colors group"
              >
                Generate Learning Path{" "}
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {!hasUnsetLevels && <SkillLevelPanel />}
    </div>
  );
}

function LegendBadge({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase text-muted-foreground bg-card/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-border">
      <div className={`w-2 h-2 rounded-full ${color}`} /> {label}
    </div>
  );
}

function ConstellationNode({
  x,
  y,
  label,
  level,
  recorded,
  delay,
  size,
  type,
  isActive,
  isHovered,
  onHover,
  onLeave,
}: any) {
  const sizeMap = {
    lg: "w-28 h-28 text-sm",
    md: "w-24 h-24 text-xs",
    sm: "w-20 h-20 text-[10px]",
  };

  const colorMap: Record<string, string> = {
    core: "var(--primary)",
    other: "#10b981",
    gap: "#f59e0b",
  };

  const ringColor = colorMap[type] || colorMap.core;
  const isGap = type === "gap";

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: isActive ? (isHovered ? 1.05 : 1) : 0.9, opacity: isActive ? 1 : 0.2 }}
      transition={{ type: "spring", delay: delay ? delay : 0, stiffness: 300, damping: 20 }}
      className={`absolute flex flex-col items-center justify-center z-10 ${isActive ? "z-20" : "z-10"}`}
      style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      onClick={() => document.getElementById("skill-levels")?.scrollIntoView({ behavior: "smooth" })}
    >
      <div
        className={`${sizeMap[size as keyof typeof sizeMap]} rounded-full bg-card shadow-sm flex items-center justify-center cursor-pointer relative transition-all duration-300 border ${isHovered ? "border-transparent shadow-lg" : "border-border/50"}`}
        style={{
          boxShadow: isHovered ? `0 0 0 2px ${ringColor}, 0 10px 30px -10px ${ringColor}80` : undefined,
        }}
      >
        {/* Animated ring for proficiency */}
        <svg
          className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none rounded-full"
          viewBox="0 0 100 100"
        >
          <circle cx="50" cy="50" r="47" fill="none" stroke="transparent" strokeWidth="2" />
          <motion.circle
            cx="50"
            cy="50"
            r="47"
            fill="none"
            stroke={ringColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="295"
            initial={{ strokeDashoffset: 295 }}
            animate={{ strokeDashoffset: 295 - 295 * (level / 100) }}
            transition={{ duration: 1.5, delay: delay + 0.5, ease: "easeOut" }}
          />
        </svg>

        <span
          className={`font-semibold z-10 px-1 text-center leading-tight transition-colors ${isHovered ? "text-foreground" : "text-foreground/80"}`}
        >
          {label}
        </span>
      </div>

      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            className="absolute -bottom-12 whitespace-nowrap text-xs font-mono font-bold bg-foreground text-background px-3 py-1.5 rounded-lg z-30 shadow-xl"
          >
            {isGap ? "GAP IDENTIFIED" : recorded ? `PROFICIENCY: ${level}%` : "CLICK TO SET YOUR LEVEL"}
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 border-x-4 border-b-4 border-x-transparent border-b-foreground" />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function ProficiencyBar({
  label,
  value,
  delay,
  evidence,
}: {
  label: string;
  value: number | null;
  delay: number;
  evidence?: string[];
}) {
  return (
    <div className="group">
      <div className="flex justify-between text-sm mb-2.5">
        <span className="font-medium text-foreground/80 group-hover:text-foreground transition-colors">
          {label}
        </span>
        {value === null ? (
          <a href="#skill-levels" className="text-xs font-semibold text-primary hover:underline">
            Set level
          </a>
        ) : (
          <span className="font-mono font-bold text-primary">{formatPercent(value)}</span>
        )}
      </div>
      <div className="h-2 w-full bg-muted/50 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          whileInView={{ width: `${value ?? 0}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1.5, delay, ease: "easeOut" }}
          className="h-full bg-primary relative"
        >
          <div
            className="absolute inset-0 bg-white/20 w-full"
            style={{ maskImage: "linear-gradient(to right, transparent, black)" }}
          />
        </motion.div>
      </div>
      {evidence && evidence.length > 0 && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          transition={{ delay: delay + 0.5 }}
          className="mt-2 flex flex-wrap gap-2"
        >
          {evidence.map((ev, idx) => (
            <span
              key={idx}
              className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded border border-primary/20 flex items-center gap-1 font-medium"
            >
              <CheckCircle2 className="w-3 h-3" /> {ev}
            </span>
          ))}
        </motion.div>
      )}
    </div>
  );
}
