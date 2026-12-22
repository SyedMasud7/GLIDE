import { useRef } from "react";
import { useReducedMotion } from "framer-motion";
import cloudFar from "../../assets/cloud-far.jpg";
import cloudMid from "../../assets/cloud-mid.jpg";

export function AmbientBackground() {
  const shouldReduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={containerRef} className="fixed inset-0 z-0 overflow-hidden pointer-events-none bg-white">
      {/* 
        1. Base Sky Gradient
      */}
      <div className="absolute inset-0 bg-gradient-to-b from-sky-50/90 via-white to-sky-100/40" />

      {/* 
        2. Far Cloud Texture Layer
        Continuous one-way drift using 3 mirrored panels for a seamless loop.
      */}
      <div className="absolute inset-[-10%] w-[120%] h-[120%] opacity-[0.10] mix-blend-normal overflow-hidden">
        {shouldReduceMotion ? (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${cloudFar})` }}
          />
        ) : (
          <div className="absolute top-0 bottom-0 left-0 w-[300%] flex animate-cloud-left">
            <div
              className="w-1/3 h-full bg-cover bg-center"
              style={{ backgroundImage: `url(${cloudFar})` }}
            />
            <div
              className="w-1/3 h-full bg-cover bg-center scale-x-[-1]"
              style={{ backgroundImage: `url(${cloudFar})` }}
            />
            <div
              className="w-1/3 h-full bg-cover bg-center"
              style={{ backgroundImage: `url(${cloudFar})` }}
            />
          </div>
        )}
      </div>

      {/* 
        3. Mid Cloud Texture Layer
        Continuous drift in the opposite direction.
      */}
      <div className="absolute inset-[-10%] w-[120%] h-[120%] opacity-[0.12] mix-blend-normal overflow-hidden">
        {shouldReduceMotion ? (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${cloudMid})` }}
          />
        ) : (
          <div className="absolute top-0 bottom-0 left-0 w-[300%] flex animate-cloud-right">
            <div
              className="w-1/3 h-full bg-cover bg-center"
              style={{ backgroundImage: `url(${cloudMid})` }}
            />
            <div
              className="w-1/3 h-full bg-cover bg-center scale-x-[-1]"
              style={{ backgroundImage: `url(${cloudMid})` }}
            />
            <div
              className="w-1/3 h-full bg-cover bg-center"
              style={{ backgroundImage: `url(${cloudMid})` }}
            />
          </div>
        )}
      </div>

      {/* 
        4. Drifting Atmospheric Haze (CSS Gradients)
        Soft, pale blue volumetric clouds drifting slowly.
      */}
      <div className="absolute inset-[-10%] w-[120%] h-[120%]">
        {!shouldReduceMotion ? (
          <>
            <div
              className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] rounded-full opacity-60 mix-blend-normal origin-bottom-right animate-haze-rotate"
              style={{ background: "radial-gradient(circle, rgba(224, 242, 254, 0.7) 0%, transparent 60%)" }}
            />

            <div
              className="absolute bottom-[-10%] right-[-10%] w-[80%] h-[80%] rounded-full opacity-70 mix-blend-normal origin-top-left animate-haze-rotate-reverse"
              style={{ background: "radial-gradient(circle, rgba(240, 249, 255, 0.8) 0%, transparent 70%)" }}
            />

            <div
              className="absolute top-[20%] left-[20%] w-[60%] h-[60%] rounded-full opacity-40 mix-blend-normal origin-center animate-haze-rotate-slow"
              style={{ background: "radial-gradient(circle, rgba(255, 255, 255, 0.9) 0%, transparent 70%)" }}
            />
          </>
        ) : (
          <>
            <div
              className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] rounded-full opacity-60 mix-blend-normal"
              style={{ background: "radial-gradient(circle, rgba(224, 242, 254, 0.7) 0%, transparent 60%)" }}
            />
            <div
              className="absolute bottom-[-10%] right-[-10%] w-[80%] h-[80%] rounded-full opacity-70 mix-blend-normal"
              style={{ background: "radial-gradient(circle, rgba(240, 249, 255, 0.8) 0%, transparent 70%)" }}
            />
            <div
              className="absolute top-[20%] left-[20%] w-[60%] h-[60%] rounded-full opacity-40 mix-blend-normal"
              style={{ background: "radial-gradient(circle, rgba(255, 255, 255, 0.9) 0%, transparent 70%)" }}
            />
          </>
        )}
      </div>

      {/* 
        5. Faint Noise Overlay
      */}
      <div
        className="absolute inset-0 opacity-[0.015] mix-blend-overlay pointer-events-none"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")',
        }}
      ></div>
    </div>
  );
}
