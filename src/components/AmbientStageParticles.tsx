"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  baseAlpha: number;
  color: string;
  twinkleSpeed: number;
}

/**
 * Ambient Cosmic Ember & Stardust Particle Rig (Oil Motion Stage Atmosphere).
 * - Continuous organic floating motion with gravitational air currents.
 * - Dynamic cursor / touch repulsion physics.
 * - Surges with speed and glow when crowd excitement increases.
 */
export function AmbientStageParticles({
  excitementLevel = 1, // 1 to 5
  className = "",
}: {
  excitementLevel?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = canvas.offsetWidth || window.innerWidth);
    let height = (canvas.height = canvas.offsetHeight || window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth || window.innerWidth;
      height = canvas.height = canvas.offsetHeight || window.innerHeight;
    };

    window.addEventListener("resize", handleResize);

    const PARTICLE_COUNT = 45;
    const particles: Particle[] = [];
    const colors = ["#818CF8", "#C7D2FE", "#FB923C", "#F59E0B", "#FFFFFF"];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const baseAlpha = 0.15 + Math.random() * 0.45;
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.2 - Math.random() * 0.5,
        radius: 1 + Math.random() * 2.2,
        alpha: baseAlpha,
        baseAlpha,
        color: colors[Math.floor(Math.random() * colors.length)],
        twinkleSpeed: 1 + Math.random() * 2,
      });
    }

    let mouseX = -1000;
    let mouseY = -1000;

    function handlePointerMove(e: MouseEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    let time = 0;

    function render() {
      if (!ctx) return;
      time += 0.02;
      ctx.clearRect(0, 0, width, height);

      const speedMultiplier = 0.8 + excitementLevel * 0.35;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Natural movement + sine wave sway
        p.x += p.vx * speedMultiplier + Math.sin(time + i) * 0.3;
        p.y += p.vy * speedMultiplier;

        // Pointer repulsion physics
        const dx = p.x - mouseX;
        const dy = p.y - mouseY;
        const dist = Math.hypot(dx, dy);
        if (dist < 120) {
          const force = (1 - dist / 120) * 1.5;
          p.x += (dx / dist) * force;
          p.y += (dy / dist) * force;
        }

        // Wrap boundaries
        if (p.y < -10) p.y = height + 10;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        // Twinkle glow
        const twinkle = Math.sin(time * p.twinkleSpeed + i) * 0.2;
        p.alpha = Math.max(0.1, Math.min(0.9, p.baseAlpha + twinkle));

        // Draw particle glow
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();

        // Extra outer aura for large particles
        if (p.radius > 2) {
          ctx.globalAlpha = p.alpha * 0.3;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(render);
    }

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [excitementLevel]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      aria-hidden="true"
    />
  );
}
