import { motion, useReducedMotion } from "framer-motion"

export function GridOverlay() {
  const shouldReduceMotion = useReducedMotion()
  
  if (shouldReduceMotion) {
    return (
      <div className="absolute inset-0 pointer-events-none z-[-1] overflow-hidden [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]">
        <div className="absolute inset-[-24px] bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
      </div>
    )
  }

  return (
    <div className="absolute inset-0 pointer-events-none z-[-1] overflow-hidden [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]">
      <motion.div 
        animate={{ y: [0, 24] }} // Move down by one grid square height
        transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        className="absolute inset-[-24px] bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"
      />
      
      {/* Occasional signal movement */}
      <motion.div
        animate={{ 
          y: [-500, 1000],
          opacity: [0, 1, 0]
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          repeatDelay: 5,
          ease: "linear"
        }}
        className="absolute left-[30%] top-0 w-[1px] h-[200px] bg-gradient-to-b from-transparent via-primary/30 to-transparent"
      />
      <motion.div
        animate={{ 
          x: [-500, 1500],
          opacity: [0, 1, 0]
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          repeatDelay: 7,
          ease: "linear"
        }}
        className="absolute top-[40%] left-0 h-[1px] w-[300px] bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent"
      />
    </div>
  );
}
