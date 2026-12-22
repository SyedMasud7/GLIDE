import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { formatPercent } from "../../lib/format";
import { levelToPercent } from "../../lib/api/services/careerService";

export function ProgressRow({
  label,
  value,
  delay,
  tooltip,
}: {
  label: string;
  value: number;
  delay: number;
  tooltip: string;
}) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className="group relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex justify-between text-sm mb-2">
        <span className="font-medium text-foreground cursor-help decoration-muted-foreground/30 underline-offset-4 hover:underline">
          {label}
        </span>
        <span className="font-mono">{formatPercent(value)}</span>
      </div>
      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 1.5, delay, type: "spring" }}
          className="h-full bg-primary relative"
        />
      </div>

      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 2 }}
            className="absolute left-0 -bottom-10 bg-popover text-popover-foreground text-xs px-3 py-2 rounded-lg shadow-xl z-50 w-max max-w-[250px] border border-border"
          >
            {tooltip}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function CareerMatchCard({ title, match, skills, gap, confidence, reason }: any) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="p-4 rounded-xl border border-border bg-card/30 hover:bg-card/80 transition-colors cursor-pointer group"
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex justify-between items-center mb-3">
        <h4 className="font-bold text-base">{title}</h4>
        <div className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-500 font-mono text-sm font-bold flex items-center gap-1.5">
          {formatPercent(match)} Profile Match
        </div>
      </div>

      <div className="flex gap-2 text-xs text-muted-foreground font-medium mb-1">
        <span>Match level: {confidence || "Developing"}</span>
        <span>•</span>
        <span className="text-amber-500">Primary Gap: {gap}</span>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mt-4 pt-4 border-t border-border"
          >
            <div className="text-xs font-semibold uppercase text-muted-foreground mb-3">Why this match?</div>
            <p className="text-sm text-foreground/80 leading-relaxed mb-4">
              {reason || "Calculated from the skills, education and experience in your profile."}
            </p>
            <div className="flex flex-wrap gap-2">
              {skills.map((s: string) => (
                <span key={s} className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-md">
                  {s}
                </span>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!expanded && (
        <div className="text-xs text-primary font-medium mt-3 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
          Why this match? <ChevronRight className="w-3 h-3" />
        </div>
      )}
    </div>
  );
}

export function SkillGapRow({ skill, current, required, priority }: any) {
  const isCritical = String(priority).toLowerCase() === "critical";
  return (
    <div className="group">
      <div className="flex justify-between text-sm mb-2">
        <span className="font-semibold text-foreground">{skill}</span>
        <span
          className={`text-xs px-2 py-0.5 rounded-full font-medium ${isCritical ? "bg-destructive/10 text-destructive" : "bg-secondary text-muted-foreground"}`}
        >
          {priority} Priority
        </span>
      </div>
      <div className="relative h-2 w-full bg-muted rounded-full overflow-hidden flex">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${levelToPercent(current)}%` }}
          transition={{ duration: 1, type: "spring" }}
          className={`h-full z-10 ${isCritical ? "bg-amber-500" : "bg-primary"}`}
        />
        <div
          className="absolute h-full border-r-2 border-foreground z-20"
          style={{ width: `${levelToPercent(required)}%` }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground mt-1 uppercase font-bold tracking-wider">
        <span>Current: {current || "Not in your profile"}</span>
        <span>Req: {required}</span>
      </div>
    </div>
  );
}

export function InsightCard({ type, desc, time }: any) {
  const isPos = type === "positive";
  const isWarn = type === "warning";

  return (
    <div
      className={`p-4 rounded-xl border border-border bg-card/30 hover:bg-muted transition-colors relative overflow-hidden group`}
    >
      {isPos && <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500" />}
      {isWarn && <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500" />}
      {!isPos && !isWarn && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />}

      <div className="pl-3">
        <div className="flex justify-between items-start mb-2">
          <p className="text-sm font-medium text-foreground/90 leading-relaxed pr-2">{desc}</p>
          <span
            className={`shrink-0 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${time === "LIVE" ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"}`}
          >
            {time}
          </span>
        </div>
      </div>
    </div>
  );
}
