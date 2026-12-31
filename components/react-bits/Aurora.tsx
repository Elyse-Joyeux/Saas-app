"use client";

import { useEffect, useRef } from "react";

type AuroraProps = {
  colorStops?: string[];
  className?: string;
};

/**
 * Lightweight CSS/canvas aurora inspired by React Bits Aurora.
 * Uses the Canvas 2D API (no extra packages such as ogl/three).
 */
export default function Aurora({
  colorStops = ["#7C3AED", "#00e3fd", "#60A5FA"],
  className = "",
}: AuroraProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let raf = 0;
    let alive = true;
    let t = 0;

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const paint = () => {
      const { width, height } = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, width, height);
      colorStops.forEach((color, index) => {
        const cx = width * (0.25 + 0.25 * index + 0.08 * Math.sin(t * 0.0004 + index));
        const cy = height * (0.2 + 0.12 * Math.cos(t * 0.00035 + index));
        const radius = Math.max(width, height) * (0.35 + index * 0.08);
        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        gradient.addColorStop(0, color);
        gradient.addColorStop(1, "transparent");
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
      });
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      if (!alive) return;
      t = now;
      paint();
      if (!reduce) raf = requestAnimationFrame(tick);
    };

    resize();
    paint();
    window.addEventListener("resize", resize);
    if (!reduce) raf = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [colorStops]);

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      <canvas ref={canvasRef} className="h-full w-full" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_20%,#050c30_75%)]" />
    </div>
  );
}
