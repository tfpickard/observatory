"use client";

import { useRef, useEffect } from "react";

interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  brightness: number;
  speed: number;
}

export default function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const starsRef = useRef<Star[]>([]);
  const mouseRef = useRef({ x: 0, y: 0 });
  const targetMouseRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();

    // Generate stars in 3D space
    const STAR_COUNT = 400;
    starsRef.current = Array.from({ length: STAR_COUNT }, () => ({
      x: (Math.random() - 0.5) * 2000,
      y: (Math.random() - 0.5) * 2000,
      z: Math.random() * 1000,
      size: Math.random() * 1.5 + 0.5,
      brightness: Math.random() * 0.6 + 0.4,
      speed: Math.random() * 0.3 + 0.1,
    }));

    const handleMouseMove = (e: MouseEvent) => {
      targetMouseRef.current = {
        x: (e.clientX / window.innerWidth - 0.5) * 30,
        y: (e.clientY / window.innerHeight - 0.5) * 30,
      };
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("resize", resize);

    const loop = (time: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const t = time / 1000;

      // Smooth mouse tracking
      mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * 0.02;
      mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * 0.02;

      ctx.fillStyle = "rgba(10,10,10,1)";
      ctx.fillRect(0, 0, w, h);

      // Draw subtle nebula clouds
      const gradient = ctx.createRadialGradient(
        w * 0.3 + mouseRef.current.x * 2,
        h * 0.4 + mouseRef.current.y * 2,
        0,
        w * 0.3,
        h * 0.4,
        w * 0.5
      );
      gradient.addColorStop(0, "rgba(0,40,80,0.08)");
      gradient.addColorStop(0.5, "rgba(20,0,40,0.05)");
      gradient.addColorStop(1, "transparent");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      const gradient2 = ctx.createRadialGradient(
        w * 0.7 - mouseRef.current.x,
        h * 0.6 - mouseRef.current.y,
        0,
        w * 0.7,
        h * 0.6,
        w * 0.4
      );
      gradient2.addColorStop(0, "rgba(0,60,60,0.06)");
      gradient2.addColorStop(0.5, "rgba(0,20,40,0.04)");
      gradient2.addColorStop(1, "transparent");
      ctx.fillStyle = gradient2;
      ctx.fillRect(0, 0, w, h);

      // Draw stars with parallax
      for (const star of starsRef.current) {
        star.z -= star.speed;
        if (star.z <= 0) {
          star.z = 1000;
          star.x = (Math.random() - 0.5) * 2000;
          star.y = (Math.random() - 0.5) * 2000;
        }

        const depth = 1000 / (star.z + 1);
        const sx = star.x * depth + w / 2 + mouseRef.current.x * depth * 0.5;
        const sy = star.y * depth + h / 2 + mouseRef.current.y * depth * 0.5;

        if (sx < -10 || sx > w + 10 || sy < -10 || sy > h + 10) continue;

        const r = star.size * depth * 0.8;
        const twinkle = 0.7 + Math.sin(t * 2 + star.x * 0.01) * 0.3;
        const alpha = star.brightness * twinkle * Math.min(1, depth * 0.5);

        // Star glow
        if (r > 0.8) {
          const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 4);
          glow.addColorStop(0, `rgba(180,220,255,${alpha * 0.15})`);
          glow.addColorStop(1, "transparent");
          ctx.fillStyle = glow;
          ctx.fillRect(sx - r * 4, sy - r * 4, r * 8, r * 8);
        }

        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.3, r), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,220,255,${alpha})`;
        ctx.fill();
      }

      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}
