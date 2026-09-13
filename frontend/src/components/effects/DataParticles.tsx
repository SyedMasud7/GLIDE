import { useState } from "react";

function generateParticles(count: number) {
  return Array.from({ length: count }).map((_, i) => ({
    id: i,
    left: Math.random() * 100, // percentage
    top: Math.random() * 100, // percentage
    duration: Math.random() * 10 + 10, // seconds
    delay: Math.random() * -20, // negative delay so they start at different phases
    opacity: Math.random() * 0.3 + 0.1,
    drift: (Math.random() - 0.5) * 50,
  }));
}

export function DataParticles({ count = 15 }: { count?: number }) {
  const [particles, setParticles] = useState(() => generateParticles(count));
  const [prevCount, setPrevCount] = useState(count);
  
  if (count !== prevCount) {
    setPrevCount(count);
    setParticles(generateParticles(count));
  }
  
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <style>
        {`
          @keyframes particle-float {
            0% {
              transform: translateY(0px) translateX(0px);
              opacity: var(--start-opacity);
            }
            100% {
              transform: translateY(-100px) translateX(calc(var(--drift) * 1px));
              opacity: 0;
            }
          }
          .data-particle {
            animation: particle-float var(--duration) linear infinite;
            animation-delay: var(--delay);
          }
          @media (prefers-reduced-motion: reduce) {
            .data-particle {
              animation: none;
              opacity: 0;
            }
          }
        `}
      </style>
      {particles.map((p) => (
        <div
          key={p.id}
          className="data-particle absolute w-1 h-1 bg-primary/40 rounded-full blur-[1px]"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            // @ts-ignore - CSS custom properties in style object
            '--start-opacity': p.opacity,
            '--duration': `${p.duration}s`,
            '--delay': `${p.delay}s`,
            '--drift': p.drift,
          }}
        />
      ))}
    </div>
  );
}
