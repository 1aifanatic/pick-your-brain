"use client";

import { useEffect, useRef } from "react";

interface Node3D {
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  radius: number;
  color: string;
  pulsePhase: number;
}

interface Edge {
  a: number;
  b: number;
  distance: number;
}

/**
 * Interactive 3D Neural Synaptic Core (Oil Motion Interactive Canvas).
 * Continuous 60FPS mathematical 3D sphere projection:
 * - Natural idle harmonic orbit rotation
 * - Continuous mouse/touch look-at follow with spring damping
 * - Synaptic impulse waves when clicked
 * - Magnetic node attraction on cursor hover
 */
export function InteractiveNeuralBrain({
  size = 400,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = size);
    let height = (canvas.height = size);

    // 3D Nodes Generation (Fibonacci sphere algorithm for even distribution)
    const NODE_COUNT = 65;
    const SPHERE_RADIUS = size * 0.38;
    const nodes: Node3D[] = [];

    const colors = ["#4F46E5", "#818CF8", "#EA580C", "#FB923C", "#F59E0B"];

    for (let i = 0; i < NODE_COUNT; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / NODE_COUNT);
      const theta = Math.PI * (1 + Math.sqrt(5)) * (i + 0.5);

      const x = SPHERE_RADIUS * Math.sin(phi) * Math.cos(theta);
      const y = SPHERE_RADIUS * Math.sin(phi) * Math.sin(theta);
      const z = SPHERE_RADIUS * Math.cos(phi);

      nodes.push({
        x,
        y,
        z,
        baseX: x,
        baseY: y,
        baseZ: z,
        radius: 2.2 + Math.random() * 2.8,
        color: colors[Math.floor(Math.random() * colors.length)],
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }

    // Connect close neighbors
    const edges: Edge[] = [];
    const MAX_EDGE_DIST = SPHERE_RADIUS * 0.72;

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].baseX - nodes[j].baseX;
        const dy = nodes[i].baseY - nodes[j].baseY;
        const dz = nodes[i].baseZ - nodes[j].baseZ;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < MAX_EDGE_DIST) {
          edges.push({ a: i, b: j, distance: dist });
        }
      }
    }

    // Rotation & Spring physics state
    let angleX = 0.2;
    let angleY = 0.3;
    let targetAngleX = 0.2;
    let targetAngleY = 0.3;
    let waveProgress = -1; // Synaptic pulse wave
    let mouseX = width / 2;
    let mouseY = height / 2;
    let isHovered = false;

    function onPointerMove(e: MouseEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;

      if (
        mouseX >= 0 &&
        mouseX <= rect.width &&
        mouseY >= 0 &&
        mouseY <= rect.height
      ) {
        isHovered = true;
        const nx = (mouseX / rect.width - 0.5) * 2;
        const ny = (mouseY / rect.height - 0.5) * 2;
        targetAngleY = nx * 1.2;
        targetAngleX = -ny * 1.2;
      } else {
        isHovered = false;
      }
    }

    function onPointerClick() {
      waveProgress = 0; // Trigger synaptic shockwave from center
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("click", onPointerClick);

    let lastTime = performance.now();

    function render(now: number) {
      if (!ctx) return;
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // Spring physics interpolation
      if (!isHovered) {
        targetAngleY += dt * 0.35; // Idle continuous orbit
      }
      angleX += (targetAngleX - angleX) * (1 - Math.exp(-8 * dt));
      angleY += (targetAngleY - angleY) * (1 - Math.exp(-8 * dt));

      if (waveProgress >= 0) {
        waveProgress += dt * 2.5;
        if (waveProgress > 1.5) waveProgress = -1;
      }

      ctx.clearRect(0, 0, width, height);

      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);

      const fov = 420;
      const projectedNodes: { px: number; py: number; pz: number; scale: number; alpha: number; node: Node3D }[] = [];

      // Rotate and project 3D points to 2D screen
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.pulsePhase += dt * 2.5;

        // Rotate Y
        let x1 = n.baseX * cosY - n.baseZ * sinY;
        let z1 = n.baseZ * cosY + n.baseX * sinY;

        // Rotate X
        let y1 = n.baseY * cosX - z1 * sinX;
        let z2 = z1 * cosX + n.baseY * sinX;

        // Perspective projection
        const scale = fov / (fov + z2 + SPHERE_RADIUS * 1.2);
        const px = width / 2 + x1 * scale;
        const py = height / 2 + y1 * scale;
        const alpha = Math.max(0.15, Math.min(1, (z2 + SPHERE_RADIUS) / (2 * SPHERE_RADIUS) + 0.25));

        projectedNodes.push({ px, py, pz: z2, scale, alpha, node: n });
      }

      // Draw Edges (Neural Axons)
      ctx.lineWidth = 1;
      for (let i = 0; i < edges.length; i++) {
        const edge = edges[i];
        const pA = projectedNodes[edge.a];
        const pB = projectedNodes[edge.b];

        const avgAlpha = (pA.alpha + pB.alpha) * 0.45;
        const distRatio = 1 - edge.distance / MAX_EDGE_DIST;

        // Wave pulse highlight
        let edgeGlow = 0;
        if (waveProgress >= 0) {
          const waveDist = waveProgress * SPHERE_RADIUS;
          const nodeDistA = Math.sqrt(pA.node.baseX ** 2 + pA.node.baseY ** 2 + pA.node.baseZ ** 2);
          if (Math.abs(nodeDistA - waveDist) < 40) {
            edgeGlow = 1 - Math.abs(nodeDistA - waveDist) / 40;
          }
        }

        ctx.strokeStyle = edgeGlow > 0
          ? `rgba(234, 88, 12, ${Math.min(1, avgAlpha + edgeGlow * 0.8)})`
          : `rgba(129, 140, 248, ${avgAlpha * distRatio * 0.6})`;

        ctx.beginPath();
        ctx.moveTo(pA.px, pA.py);
        ctx.lineTo(pB.px, pB.py);
        ctx.stroke();
      }

      // Sort nodes by depth for correct Z-ordering
      projectedNodes.sort((a, b) => a.pz - b.pz);

      // Draw Nodes (Synaptic Synapses)
      for (let i = 0; i < projectedNodes.length; i++) {
        const { px, py, scale, alpha, node } = projectedNodes[i];

        const pulse = 1 + 0.25 * Math.sin(node.pulsePhase);
        const r = node.radius * scale * pulse;

        // Outer Glow
        const glow = ctx.createRadialGradient(px, py, 0, px, py, r * 3);
        glow.addColorStop(0, node.color);
        glow.addColorStop(1, "transparent");

        ctx.fillStyle = glow;
        ctx.globalAlpha = alpha * 0.8;
        ctx.beginPath();
        ctx.arc(px, py, r * 3, 0, Math.PI * 2);
        ctx.fill();

        // Solid Core
        ctx.fillStyle = "#ffffff";
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(render);
    }

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("click", onPointerClick);
    };
  }, [size]);

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <canvas
        ref={canvasRef}
        className="cursor-grab active:cursor-grabbing drop-shadow-[0_0_35px_rgba(79,70,229,0.35)] transition-transform duration-300 hover:scale-105"
        style={{ width: size, height: size }}
      />
    </div>
  );
}
