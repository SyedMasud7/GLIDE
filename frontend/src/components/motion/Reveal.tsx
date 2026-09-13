import { motion, useReducedMotion } from "framer-motion"
import type { ReactNode, CSSProperties } from "react"

export interface RevealProps {
  children: ReactNode
  delay?: number
  className?: string
  width?: "fit-content" | "100%"
  duration?: number
  style?: CSSProperties
}

// Easing for smooth, premium feel
const EASE: [number, number, number, number] = [0.21, 0.47, 0.32, 0.98]
const VIEWPORT_MARGIN = "-15%"

export function RevealUp({ children, delay = 0, className = "", duration = 0.5, style }: RevealProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: VIEWPORT_MARGIN }}
      transition={{ duration, delay, ease: EASE }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  )
}

export function RevealLeft({ children, delay = 0, className = "", duration = 0.5, style }: RevealProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      initial={{ opacity: 0, x: shouldReduceMotion ? 0 : 20 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: VIEWPORT_MARGIN }}
      transition={{ duration, delay, ease: EASE }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  )
}

export function RevealRight({ children, delay = 0, className = "", duration = 0.5, style }: RevealProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      initial={{ opacity: 0, x: shouldReduceMotion ? 0 : -20 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: VIEWPORT_MARGIN }}
      transition={{ duration, delay, ease: EASE }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  )
}

export function ScaleReveal({ children, delay = 0, className = "", duration = 0.6, style }: RevealProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, margin: VIEWPORT_MARGIN }}
      transition={{ duration, delay, type: "spring", stiffness: 100, damping: 20 }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  )
}

interface StaggerContainerProps {
  children: ReactNode
  className?: string
  delayChildren?: number
  staggerChildren?: number
  style?: CSSProperties
}

export function StaggerContainer({ 
  children, 
  className = "",
  delayChildren = 0,
  staggerChildren = 0.07,
  style
}: StaggerContainerProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: VIEWPORT_MARGIN }}
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            delayChildren,
            staggerChildren: shouldReduceMotion ? 0 : staggerChildren,
          },
        },
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({ children, className = "", style }: { children: ReactNode, className?: string, style?: CSSProperties }) {
  const shouldReduceMotion = useReducedMotion()
  
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 15 },
        visible: { 
          opacity: 1, 
          y: 0,
          transition: { duration: 0.4, ease: EASE }
        },
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  )
}

export function Reveal({ children, delay = 0, className = "", duration = 0.4, style }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: VIEWPORT_MARGIN }}
      transition={{ duration, delay, ease: EASE }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  )
}
