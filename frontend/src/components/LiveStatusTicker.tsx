import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

// Names of GLIDE features. They must not read as live events, because none are tracked here.
const STATUS_MESSAGES = [
  "PROFILE ANALYSIS",
  "MARKET SIGNALS",
  "SKILL GAPS",
  "DEMAND FORECASTS",
  "CAREER MATCHING",
];

export function LiveStatusTicker() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % STATUS_MESSAGES.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-3 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold tracking-widest uppercase text-muted-foreground backdrop-blur-md shadow-sm overflow-hidden group hover:bg-white/10 transition-colors">
      <div className="relative flex items-center justify-center w-2 h-2">
        <motion.div
          animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 bg-emerald-400 rounded-full blur-[2px]"
        />
        <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full relative z-10" />
      </div>
      <div className="relative overflow-hidden h-3.5 w-[220px]">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={currentIndex}
            initial={{ y: 15, opacity: 0, filter: "blur(2px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: -15, opacity: 0, filter: "blur(2px)" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} // smooth ease out
            className="absolute inset-0 whitespace-nowrap text-white/70 group-hover:text-white transition-colors"
          >
            {STATUS_MESSAGES[currentIndex]}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
