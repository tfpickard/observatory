"use client";

import { useRef, useEffect } from "react";
import Link from "next/link";

interface VisualizationCardProps {
  title: string;
  description: string;
  href: string;
  color: string;
  drawPreview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;
}

export default function VisualizationCard({
  title,
  description,
  href,
  color,
  drawPreview,
}: VisualizationCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const loop = (t: number) => {
      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, rect.width, rect.height);
      drawPreview(ctx, rect.width, rect.height, t);
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(animRef.current);
  }, [drawPreview]);

  return (
    <Link href={href} className="group block">
      <div
        className="relative overflow-hidden rounded-lg border transition-all duration-300 hover:scale-[1.02]"
        style={{
          borderColor: `${color}33`,
          background: "linear-gradient(145deg, #111 0%, #0a0a0a 100%)",
        }}
      >
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 30px ${color}15, 0 0 40px ${color}10`,
          }}
        />
        <canvas
          ref={canvasRef}
          className="w-full h-40"
          style={{ display: "block" }}
        />
        <div className="p-4 relative">
          <div className="flex items-center justify-between mb-1">
            <h3
              className="font-mono font-bold text-sm tracking-wide"
              style={{ color }}
            >
              {title}
            </h3>
            <span className="flex items-center gap-1.5 text-[10px] font-mono">
              <span className="relative flex h-1.5 w-1.5">
                <span
                  className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                  style={{ backgroundColor: color }}
                />
                <span
                  className="relative inline-flex rounded-full h-1.5 w-1.5"
                  style={{ backgroundColor: color }}
                />
              </span>
              <span style={{ color: `${color}aa` }}>LIVE</span>
            </span>
          </div>
          <p className="text-gray-500 text-xs font-mono">{description}</p>
        </div>
      </div>
    </Link>
  );
}
