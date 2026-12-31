"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";

type Variant = "linear" | "flow" | "conic";

export interface GradientTextProps {
  children?: ReactNode;
  colors?: string[];
  animationSpeed?: number;
  variant?: Variant;
  angle?: number;
  direction?: "horizontal" | "vertical" | "diagonal";
  scale?: number;
  yoyo?: boolean;
  glow?: number;
  className?: string;
  style?: CSSProperties;
}

const VARIANTS: Variant[] = ["linear", "flow", "conic"];
const ANGLES: Record<string, number> = { horizontal: 90, vertical: 180, diagonal: 135 };
const TAU = Math.PI * 2;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export default function GradientText({
  children,
  colors = ["#A78BFA", "#22D3EE", "#60A5FA"],
  animationSpeed = 8,
  variant = "linear",
  angle = 90,
  direction,
  scale = 3,
  yoyo = true,
  glow = 0.35,
  className = "",
  style,
}: GradientTextProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const palette = colors.length > 1 ? colors : [colors[0] ?? "#ffffff", colors[0] ?? "#ffffff"];
  const settingsRef = useRef({
    colors: palette,
    speed: Math.max(0.2, animationSpeed),
    variant: VARIANTS.includes(variant) ? variant : "linear",
    angle: direction ? (ANGLES[direction] ?? angle) : angle,
    scale: clamp(scale, 1, 6),
    yoyo,
  });

  // Keep the animation loop's settings current without touching the ref during render.
  useEffect(() => {
    settingsRef.current = {
      colors: palette,
      speed: Math.max(0.2, animationSpeed),
      variant: VARIANTS.includes(variant) ? variant : "linear",
      angle: direction ? (ANGLES[direction] ?? angle) : angle,
      scale: clamp(scale, 1, 6),
      yoyo,
    };
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const state = { time: 0 };
    let raf = 0;
    let last = 0;
    let alive = true;

    const paint = () => {
      const s = settingsRef.current;
      const list = s.colors;
      const cycle = state.time / s.speed;
      let image: string;
      if (s.variant === "flow") {
        const blobs = list.map((color, i) => {
          const spin = cycle * TAU;
          const rate = 0.55 + ((i * 0.618) % 1) * 0.5;
          const x = 50 + 44 * Math.sin(spin * rate + i * 2.1);
          const y = 50 + 40 * Math.sin(spin * (rate * 0.83 + 0.21) + i * 1.3);
          return `radial-gradient(ellipse ${(22 + 12 * s.scale).toFixed(1)}% ${(60 + 30 * s.scale).toFixed(1)}% at ${x.toFixed(2)}% ${y.toFixed(2)}%, ${color} 0%, transparent 100%)`;
        });
        image = `${blobs.join(", ")}, linear-gradient(${s.angle}deg, ${list.join(", ")})`;
      } else if (s.variant === "conic") {
        const sway = s.yoyo ? Math.sin(cycle * Math.PI) * 50 : cycle * 360;
        image = `repeating-conic-gradient(from ${(sway - 30).toFixed(2)}deg at 50% 50%, ${[...list, list[0]].map((color, i) => `${color} ${((i / list.length) * 60 * (3 / s.scale)).toFixed(2)}deg`).join(", ")})`;
      } else {
        const loop = [...list, list[0]];
        const period = 100 * s.scale;
        let offset: number;
        if (s.yoyo) {
          const swing = cycle % 2;
          const t = swing < 1 ? swing : 2 - swing;
          offset = (0.5 - Math.cos(Math.PI * t) / 2) * (period - 100);
        } else {
          offset = (cycle % 1) * period;
        }
        const stops = loop.map((color, i) => `${color} ${((i / (loop.length - 1)) * period - offset).toFixed(2)}%`);
        image = `repeating-linear-gradient(${s.angle}deg, ${stops.join(", ")})`;
      }
      root.style.setProperty("--gt-gradient", image);
    };

    const tick = (now: number) => {
      raf = 0;
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (!reduce) state.time += dt;
      paint();
      if (!reduce) raf = requestAnimationFrame(tick);
    };

    paint();
    if (!reduce) raf = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, []);

  const loop = [...palette, palette[0]];

  return (
    <span
      ref={rootRef}
      className={`relative inline-flex max-w-full items-center justify-center isolate ${className}`}
      style={
        {
          "--gt-gradient": `linear-gradient(${direction ? (ANGLES[direction] ?? angle) : angle}deg, ${loop.join(", ")})`,
          "--gt-glow": clamp(glow, 0, 1),
          ...style,
        } as CSSProperties
      }
    >
      <span className="relative inline-block">
        <span className="inline-block bg-clip-text [-webkit-background-clip:text] [-webkit-text-fill-color:transparent] [background-image:var(--gt-gradient)]">
          {children}
        </span>
        {glow > 0 ? (
          <span
            className="pointer-events-none absolute inset-0 -z-10 select-none bg-clip-text opacity-[var(--gt-glow)] [-webkit-background-clip:text] [-webkit-text-fill-color:transparent] [background-image:var(--gt-gradient)] [filter:blur(0.3em)_saturate(1.4)]"
            aria-hidden="true"
          >
            {children}
          </span>
        ) : null}
      </span>
    </span>
  );
}
