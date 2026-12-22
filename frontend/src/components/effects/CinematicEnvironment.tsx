import { useEffect, useRef } from "react";
import { motion, useTransform, useSpring, useReducedMotion } from "framer-motion";

// Import the generated cloud textures
import cloudFar from "../../assets/cloud-far.jpg";
import cloudMid from "../../assets/cloud-mid.jpg";

export function CinematicEnvironment() {
  const shouldReduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  // Setup mouse parallax using fast Framer Motion springs
  const mouseX = useSpring(0, { stiffness: 30, damping: 30 });
  const mouseY = useSpring(0, { stiffness: 30, damping: 30 });

  useEffect(() => {
    if (shouldReduceMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      // Normalize mouse position between -1 and 1
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = (e.clientY / window.innerHeight) * 2 - 1;

      mouseX.set(x);
      mouseY.set(y);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [mouseX, mouseY, shouldReduceMotion]);

  // Parallax layers based on mouse (secondary to autonomous movement)
  const farX = useTransform(mouseX, [-1, 1], ["-1%", "1%"]);
  const farY = useTransform(mouseY, [-1, 1], ["-1%", "1%"]);

  const midX = useTransform(mouseX, [-1, 1], ["-2%", "2%"]);
  const midY = useTransform(mouseY, [-1, 1], ["-2%", "2%"]);

  const fgX = useTransform(mouseX, [-1, 1], ["-3%", "3%"]);
  const fgY = useTransform(mouseY, [-1, 1], ["-3%", "3%"]);

  return (
    <motion.div
      ref={containerRef}
      className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none bg-white dark:bg-slate-950 transition-colors duration-1000 brightness-[2.0]"
    >
      {/* 
        1. Deep Atmosphere (Background Sky)
        Brighter in light mode, deep in dark mode.
      */}
      <div className="absolute inset-[-10%] w-[120%] h-[120%]">
        {/* Soft atmospheric haze from bottom left */}
        <div
          className="absolute bottom-[-20%] left-[-10%] w-[100%] h-[100%] rounded-full opacity-0 dark:opacity-40 mix-blend-multiply dark:mix-blend-screen blur-[100px]"
          style={{ background: "radial-gradient(circle, rgba(186, 230, 253, 0.4) 0%, transparent 80%)" }}
        />

        {/* Continuous drifting sunlight from top right */}
        {!shouldReduceMotion ? (
          <motion.div
            className="absolute top-[-30%] right-[-10%] w-[90%] h-[90%] rounded-full opacity-[0.9] dark:opacity-20 mix-blend-overlay dark:mix-blend-screen blur-[100px]"
            animate={{
              x: ["-5%", "5%", "-5%"],
              y: ["-2%", "2%", "-2%"],
              scale: [1, 1.1, 1],
              opacity: [0.7, 1, 0.7],
            }}
            transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
            style={{
              background:
                "radial-gradient(circle, rgba(253, 224, 71, 0.4) 0%, rgba(251, 146, 60, 0.1) 40%, transparent 80%)",
            }}
          />
        ) : (
          <div
            className="absolute top-[-30%] right-[-10%] w-[90%] h-[90%] rounded-full opacity-[0.9] dark:opacity-20 mix-blend-overlay dark:mix-blend-screen blur-[100px]"
            style={{
              background:
                "radial-gradient(circle, rgba(253, 224, 71, 0.4) 0%, rgba(251, 146, 60, 0.1) 40%, transparent 80%)",
            }}
          />
        )}
      </div>

      {/* 
        2. Far Cirrus Clouds
        Highly realistic, high-altitude clouds. Noticeable continuous drift.
      */}
      <motion.div
        className="absolute inset-[-30%] w-[160%] h-[160%] opacity-[0.7] dark:opacity-[0.3] mix-blend-screen"
        style={{ x: farX, y: farY }}
      >
        {shouldReduceMotion ? (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${cloudFar})`, transform: "scale(1.2)" }}
          />
        ) : (
          <motion.div
            className="absolute inset-0 bg-cover bg-center"
            animate={{ x: ["-5%", "5%", "-5%"], y: ["-1%", "1%", "-1%"], scale: [1.2, 1.25, 1.2] }}
            transition={{ duration: 40, repeat: Infinity, ease: "easeInOut" }}
            style={{ backgroundImage: `url(${cloudFar})` }}
          />
        )}
      </motion.div>

      {/* 
        3. Mid-Depth Volumetric Clouds
        Faster autonomous drift for noticeable live motion.
      */}
      <motion.div
        className="absolute inset-[-30%] w-[160%] h-[160%] opacity-[0.85] dark:opacity-[0.4] mix-blend-screen"
        style={{ x: midX, y: midY }}
      >
        {shouldReduceMotion ? (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${cloudMid})`, transform: "scale(1.3)" }}
          />
        ) : (
          <motion.div
            className="absolute inset-0 bg-cover bg-center"
            animate={{ x: ["5%", "-5%", "5%"], y: ["1%", "-2%", "1%"], scale: [1.3, 1.4, 1.3] }}
            transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
            style={{ backgroundImage: `url(${cloudMid})` }}
          />
        )}
      </motion.div>

      {/* 
        4. Foreground Intelligence Haze / Particles
        NO GRID. Only faint light points blending seamlessly.
      */}
      <motion.div className="absolute inset-[-10%] w-[120%] h-[120%]" style={{ x: fgX, y: fgY }}>
        {/* Tiny intelligence signal dots blending into the cloud haze */}
        {!shouldReduceMotion && (
          <>
            <motion.div
              animate={{ y: [-30, 30], x: [-10, 10], opacity: [0, 0.7, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-[25%] left-[20%] w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_15px_var(--primary)] mix-blend-screen"
            />
            <motion.div
              animate={{ y: [20, -20], x: [10, -10], opacity: [0, 0.5, 0] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
              className="absolute top-[40%] right-[22%] w-1 h-1 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,1)] mix-blend-screen"
            />
            <motion.div
              animate={{ x: [-20, 20], y: [-5, 5], opacity: [0, 0.6, 0] }}
              transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 3 }}
              className="absolute bottom-[30%] left-[35%] w-1.5 h-1.5 rounded-full bg-amber-200 shadow-[0_0_12px_rgba(253,230,138,0.8)] mix-blend-screen"
            />
          </>
        )}
      </motion.div>

      {/* Soft airy wash to brighten clouds and shift toward softer white/light tones */}
      <div className="absolute inset-0 bg-white/30 dark:bg-transparent pointer-events-none" />

      {/* Screen-wide vignette for cinematic focus - much lighter in light mode */}
      <div className="absolute inset-0 shadow-[inset_0_0_250px_rgba(255,255,255,1)] dark:shadow-[inset_0_0_150px_rgba(0,0,0,0.8)] pointer-events-none" />
    </motion.div>
  );
}
