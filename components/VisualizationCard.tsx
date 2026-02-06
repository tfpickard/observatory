"use client";

import { useRef, useEffect, useState } from "react";
import Link from "next/link";

interface VisualizationCardProps {
  title: string;
  description: string;
  href: string;
  color: string;
  tag?: string;
  drawPreview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;
}

export default function VisualizationCard({
  title,
  description,
  href,
  color,
  tag,
  drawPreview,
}: VisualizationCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [isHovered, setIsHovered] = useState(false);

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
      ctx.fillStyle = "#0d0d0d";
      ctx.fillRect(0, 0, rect.width, rect.height);
      drawPreview(ctx, rect.width, rect.height, t);
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(animRef.current);
  }, [drawPreview]);

  return (
    <Link
      href={href}
      className="group block"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className="relative overflow-hidden rounded-lg transition-all duration-500 hover:scale-[1.03]"
        style={
          {
            "--border-color": `${color}60`,
            "--border-color-secondary": `${color}20`,
            background: "linear-gradient(145deg, #111 0%, #0a0a0a 100%)",
          } as React.CSSProperties
        }
      >
        {/* Animated border */}
        <div
          className="absolute inset-0 rounded-lg transition-opacity duration-500 pointer-events-none"
          style={{
            opacity: isHovered ? 1 : 0,
            background: `linear-gradient(135deg, ${color}40, transparent 40%, transparent 60%, ${color}20)`,
            padding: "1px",
            WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
        />

        {/* Subtle default border */}
        <div
          className="absolute inset-0 rounded-lg pointer-events-none transition-opacity duration-500"
          style={{
            opacity: isHovered ? 0 : 1,
            border: `1px solid ${color}15`,
          }}
        />

        {/* Glow effect on hover */}
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 40px ${color}10, 0 0 60px ${color}08`,
          }}
        />

        {/* Canvas preview - taller */}
        <div className="relative">
          <canvas
            ref={canvasRef}
            className="w-full h-48"
            style={{ display: "block" }}
          />
          {/* Gradient fade at bottom of canvas */}
          <div
            className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
            style={{
              background: "linear-gradient(transparent, #0a0a0a)",
            }}
          />

          {/* Tag badge */}
          {tag && (
            <div
              className="absolute top-3 right-3 px-2 py-0.5 rounded text-[9px] font-mono font-medium tracking-wider border"
              style={{
                color: `${color}cc`,
                borderColor: `${color}30`,
                backgroundColor: `${color}08`,
                backdropFilter: "blur(8px)",
              }}
            >
              {tag}
            </div>
          )}
        </div>

        {/* Card content */}
        <div className="px-4 pb-4 pt-1 relative">
          <div className="flex items-center justify-between mb-2">
            <h3
              className="font-mono font-bold text-sm tracking-wider transition-all duration-300"
              style={{
                color,
                textShadow: isHovered ? `0 0 15px ${color}50` : "none",
              }}
            >
              {title}
            </h3>
            <span className="flex items-center gap-1.5 text-[9px] font-mono">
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
              <span style={{ color: `${color}99` }}>LIVE</span>
            </span>
          </div>
          <p className="text-gray-500 text-[11px] font-mono leading-relaxed">
            {description}
          </p>

          {/* Enter indicator on hover */}
          <div
            className="mt-3 flex items-center gap-2 font-mono text-[10px] transition-all duration-300 overflow-hidden"
            style={{
              color: `${color}80`,
              maxHeight: isHovered ? "24px" : "0",
              opacity: isHovered ? 1 : 0,
            }}
          >
            <span className="tracking-wider">ENTER VISUALIZATION</span>
            <span>&rarr;</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
