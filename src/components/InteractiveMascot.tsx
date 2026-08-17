"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Interactive "Brainy" Mascot (Oil-Motion Cursor Tracking Rig).
 * - Continuous dual-axis eye & pupil orientation following user mouse / touch.
 * - Random natural eyelid blinks (every 3-5s).
 * - Squish & pop spring physics when hovered or clicked.
 * - Cheerful energy pulses.
 */
export function InteractiveMascot({
  size = 64,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [blinking, setBlinking] = useState(false);
  const [squished, setSquished] = useState(false);

  // Eye tracking logic
  useEffect(() => {
    function handlePointerMove(e: MouseEvent) {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const angle = Math.atan2(dy, dx);
      const distance = Math.min(Math.hypot(dx, dy) / 35, 4.5); // Max pupil offset = 4.5px

      setEyeOffset({
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
      });
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, []);

  // Natural spontaneous blinking
  useEffect(() => {
    const interval = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 160);
    }, 3800 + Math.random() * 2000);

    return () => clearInterval(interval);
  }, []);

  function handleClick() {
    setSquished(true);
    setTimeout(() => setSquished(false), 300);
  }

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      style={{
        width: size,
        height: size,
        transform: squished ? "scale(1.2, 0.82)" : "scale(1)",
        transition: "transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1)",
      }}
      className={`group relative cursor-pointer select-none ${className}`}
      title="Brainy, Pick Your Brain's interactive mascot (click me!)"
    >
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full drop-shadow-[0_4px_12px_rgba(79,70,229,0.3)] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3"
      >
        <defs>
          {/* Vibrant Brain Gradient */}
          <linearGradient id="brainGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818CF8" />
            <stop offset="45%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#3730A3" />
          </linearGradient>

          {/* Golden Aura Glow */}
          <linearGradient id="cheekGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
        </defs>

        {/* Ambient Halo Pulse */}
        <circle
          cx="50"
          cy="50"
          r="44"
          className="animate-ping opacity-20"
          fill="#4F46E5"
        />

        {/* Brain Lobes Body */}
        {/* Left Lobes */}
        <path
          d="M 50,22 
             C 42,16 26,18 22,30 
             C 16,36 14,48 20,58 
             C 16,68 22,80 34,82 
             C 42,84 48,78 50,72"
          fill="url(#brainGrad)"
        />
        {/* Right Lobes */}
        <path
          d="M 50,22 
             C 58,16 74,18 78,30 
             C 84,36 86,48 80,58 
             C 84,68 78,80 66,82 
             C 58,84 52,78 50,72"
          fill="url(#brainGrad)"
        />

        {/* Neural Synapse Sulcus Details */}
        <path
          d="M 32,38 C 40,36 44,46 36,52"
          stroke="#C7D2FE"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
          opacity="0.8"
        />
        <path
          d="M 68,38 C 60,36 56,46 64,52"
          stroke="#C7D2FE"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
          opacity="0.8"
        />
        <path
          d="M 34,66 C 40,68 44,60 48,64"
          stroke="#C7D2FE"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          opacity="0.8"
        />
        <path
          d="M 66,66 C 60,68 56,60 52,64"
          stroke="#C7D2FE"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          opacity="0.8"
        />

        {/* Rosy Cheeks */}
        <ellipse cx="28" cy="58" rx="5" ry="3" fill="url(#cheekGrad)" opacity="0.85" />
        <ellipse cx="72" cy="58" rx="5" ry="3" fill="url(#cheekGrad)" opacity="0.85" />

        {/* Eyes (Tracking Cursor Rig) */}
        {!blinking ? (
          <>
            {/* Left Eye White */}
            <circle cx="38" cy="50" r="7.5" fill="#FFFFFF" />
            {/* Left Pupil (Calculated Angle Offset) */}
            <circle
              cx={38 + eyeOffset.x}
              cy={50 + eyeOffset.y}
              r="4.2"
              fill="#1E1B4B"
            />
            {/* Left Eye Light Catch */}
            <circle
              cx={38 + eyeOffset.x - 1.2}
              cy={50 + eyeOffset.y - 1.2}
              r="1.4"
              fill="#FFFFFF"
            />

            {/* Right Eye White */}
            <circle cx="62" cy="50" r="7.5" fill="#FFFFFF" />
            {/* Right Pupil (Calculated Angle Offset) */}
            <circle
              cx={62 + eyeOffset.x}
              cy={50 + eyeOffset.y}
              r="4.2"
              fill="#1E1B4B"
            />
            {/* Right Eye Light Catch */}
            <circle
              cx={62 + eyeOffset.x - 1.2}
              cy={50 + eyeOffset.y - 1.2}
              r="1.4"
              fill="#FFFFFF"
            />
          </>
        ) : (
          /* Natural Blink Arc */
          <>
            <path
              d="M 31,51 Q 38,57 45,51"
              stroke="#1E1B4B"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 55,51 Q 62,57 69,51"
              stroke="#1E1B4B"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          </>
        )}

        {/* Cheerful Smile */}
        <path
          d="M 44,58 Q 50,66 56,58"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />

        {/* Little Synaptic Spark Crown */}
        <path
          d="M 50,12 L 50,6"
          stroke="#EA580C"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="50" cy="5" r="2.5" fill="#F59E0B" className="animate-ping" />
      </svg>
    </div>
  );
}
