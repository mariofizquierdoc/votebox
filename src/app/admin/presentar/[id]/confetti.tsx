"use client";

import { useEffect, useRef } from "react";

// A small self-written confetti burst on a full-screen canvas, in the theme's colors.
// Each change of `fire` (above 0) launches one burst; the canvas ignores the mouse.

const PARTICLES = 160;
const DURATION_MS = 2600;
const COLOR_TOKENS = ["--vb-bar-winner", "--vb-accent", "--vb-script", "--vb-bar"];

type Particle = { x: number; y: number; vx: number; vy: number; size: number; spin: number; angle: number; color: string };

export function Confetti({ fire }: { fire: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!fire || !canvas || !ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const style = getComputedStyle(canvas);
    const colors = COLOR_TOKENS.map((v) => style.getPropertyValue(v).trim()).filter(Boolean);
    if (colors.length === 0) colors.push("#e30b2f", "#0b3d7a");

    // Two cannons in the bottom corners, aimed up and inwards.
    const particles: Particle[] = Array.from({ length: PARTICLES }, (_, i) => {
      const left = i % 2 === 0;
      const angle = (left ? -60 : -120) * (Math.PI / 180) + (Math.random() - 0.5) * 0.7;
      const speed = h * (0.018 + Math.random() * 0.014);
      return {
        x: left ? 0 : w,
        y: h,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 6 + Math.random() * 8,
        spin: (Math.random() - 0.5) * 0.3,
        angle: Math.random() * Math.PI,
        color: colors[i % colors.length],
      };
    });

    const start = performance.now();
    let frame = 0;
    function draw(now: number) {
      const elapsed = now - start;
      ctx!.clearRect(0, 0, w, h);
      ctx!.globalAlpha = Math.max(0, 1 - Math.max(0, elapsed - DURATION_MS * 0.6) / (DURATION_MS * 0.4));
      for (const p of particles) {
        p.vy += h * 0.0006; // gravity
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.spin;
        ctx!.save();
        ctx!.translate(p.x, p.y);
        ctx!.rotate(p.angle);
        ctx!.fillStyle = p.color;
        ctx!.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx!.restore();
      }
      if (elapsed < DURATION_MS) frame = requestAnimationFrame(draw);
      else ctx!.clearRect(0, 0, w, h);
    }
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [fire]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 h-full w-full" />;
}
