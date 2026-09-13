import { useEffect, useRef } from "react";

export function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Passive listener for better scroll/mousemove performance
    const updateMousePosition = (e: MouseEvent) => {
      if (glowRef.current) {
        // Direct DOM manipulation bypasses React render cycle
        glowRef.current.style.setProperty('--x', `${e.clientX}px`);
        glowRef.current.style.setProperty('--y', `${e.clientY}px`);
      }
    };

    window.addEventListener("mousemove", updateMousePosition, { passive: true });
    return () => window.removeEventListener("mousemove", updateMousePosition);
  }, []);

  return (
    <div
      ref={glowRef}
      className="pointer-events-none fixed inset-0 z-50 transition-opacity duration-300"
      style={{
        background: `radial-gradient(600px circle at var(--x, 50vw) var(--y, 50vh), rgba(255,255,255,0.03), transparent 40%)`,
      }}
    />
  );
}
