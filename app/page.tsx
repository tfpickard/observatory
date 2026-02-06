"use client";

import { useCallback } from "react";
import VisualizationCard from "@/components/VisualizationCard";
import { PROJECT_COLORS } from "@/lib/color";

const projects = [
  {
    title: "PACKET ENTROPY",
    description: "Internet traffic entropy as a chaotic particle field",
    href: "/entropy",
    color: PROJECT_COLORS.entropy,
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      for (let i = 0; i < 60; i++) {
        const x = ((Math.sin(i * 0.7 + s * 0.5) + 1) / 2) * w;
        const y = ((Math.cos(i * 1.1 + s * 0.3) + 1) / 2) * h;
        const r = 1 + Math.sin(i + s) * 0.5;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,255,255,${0.3 + Math.sin(i + s) * 0.2})`;
        ctx.fill();
      }
    },
  },
  {
    title: "BLOCKCHAIN MEMBRANE",
    description: "Bitcoin mempool as a vibrating 2D wave membrane",
    href: "/membrane",
    color: PROJECT_COLORS.membrane,
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      const res = 20;
      const cw = w / res;
      const ch = h / res;
      for (let i = 0; i < res; i++) {
        for (let j = 0; j < res; j++) {
          const v = Math.sin(i * 0.5 + s * 2) * Math.cos(j * 0.5 + s * 1.5) * 0.5;
          const hue = v > 0 ? 280 + v * 40 : 240 + v * 40;
          const light = 20 + Math.abs(v) * 60;
          ctx.fillStyle = `hsl(${hue},80%,${light}%)`;
          ctx.fillRect(i * cw, j * ch, cw + 1, ch + 1);
        }
      }
    },
  },
  {
    title: "RADIO INTERFERENCE",
    description: "Aircraft RF sources creating wave interference patterns",
    href: "/interference",
    color: PROJECT_COLORS.interference,
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      const sources = [
        { x: w * 0.3, y: h * 0.4 },
        { x: w * 0.7, y: h * 0.6 },
        { x: w * 0.5, y: h * 0.2 },
      ];
      const res = 8;
      for (let x = 0; x < w; x += res) {
        for (let y = 0; y < h; y += res) {
          let val = 0;
          for (const src of sources) {
            const d = Math.sqrt((x - src.x) ** 2 + (y - src.y) ** 2);
            val += Math.sin(d * 0.08 - s * 3);
          }
          const intensity = (val / sources.length + 1) / 2;
          ctx.fillStyle = `rgba(0,${Math.floor(intensity * 180)},${Math.floor(intensity * 255)},0.8)`;
          ctx.fillRect(x, y, res, res);
        }
      }
    },
  },
  {
    title: "WIKIPEDIA GRAVITY",
    description: "N-body gravitational simulation of article relationships",
    href: "/wikigravity",
    color: PROJECT_COLORS.wikigravity,
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      const nodes = Array.from({ length: 12 }, (_, i) => ({
        x: w / 2 + Math.cos(i * 0.52 + s * 0.3) * (30 + i * 8),
        y: h / 2 + Math.sin(i * 0.73 + s * 0.2) * (20 + i * 6),
        r: 2 + (i % 4),
      }));
      ctx.strokeStyle = "rgba(0,255,0,0.1)";
      ctx.lineWidth = 0.5;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          if (Math.abs(i - j) < 4) {
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }
      for (const n of nodes) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,255,0,0.6)";
        ctx.fill();
      }
    },
  },
  {
    title: "DEPENDENCY CONSTELLATION",
    description: "npm package dependencies as a stellar gravitational system",
    href: "/depgraph",
    color: PROJECT_COLORS.depgraph,
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      for (let i = 0; i < 15; i++) {
        const x = w / 2 + Math.cos(i * 0.8 + s * 0.2) * (20 + i * 7);
        const y = h / 2 + Math.sin(i * 1.1 + s * 0.15) * (15 + i * 5);
        const r = 1 + (i % 3) * 1.5;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
        grad.addColorStop(0, "rgba(255,136,0,0.8)");
        grad.addColorStop(1, "rgba(255,136,0,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,200,100,0.9)";
        ctx.fill();
      }
    },
  },
  {
    title: "SEISMIC RESONANCE",
    description: "Earth responding to live earthquake data with wave propagation",
    href: "/seismic",
    color: PROJECT_COLORS.seismic,
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      ctx.fillStyle = "#0a1525";
      ctx.fillRect(0, 0, w, h);
      // Simplified world outline
      ctx.strokeStyle = "rgba(255,50,50,0.15)";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(w * 0.1, h * 0.15, w * 0.8, h * 0.7);
      // Wave rings from quake points
      const quakes = [
        { x: w * 0.35, y: h * 0.4 },
        { x: w * 0.7, y: h * 0.6 },
      ];
      for (const q of quakes) {
        for (let ring = 0; ring < 4; ring++) {
          const radius = ((s * 20 + ring * 15) % 60) + 5;
          const alpha = Math.max(0, 1 - radius / 60);
          ctx.beginPath();
          ctx.arc(q.x, q.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,80,50,${alpha * 0.5})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(q.x, q.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,80,50,0.8)";
        ctx.fill();
      }
    },
  },
];

export default function Home() {
  const renderPreview = useCallback(
    (idx: number) => projects[idx].preview,
    []
  );

  return (
    <div className="pt-12 min-h-screen bg-bg">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="font-mono text-3xl font-bold tracking-wider mb-3 text-glow-cyan text-neon-cyan">
            ALGORITHMIC OBSERVATORY
          </h1>
          <p className="font-mono text-sm text-gray-500 max-w-xl mx-auto">
            Live data visualizations exploring physics simulations, network
            dynamics, and the digital world in real-time.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project, i) => (
            <VisualizationCard
              key={project.href}
              title={project.title}
              description={project.description}
              href={project.href}
              color={project.color}
              drawPreview={renderPreview(i)}
            />
          ))}
        </div>
        <div className="text-center mt-16 font-mono text-xs text-gray-700">
          <p>Built with Next.js, Canvas API, and live data feeds</p>
        </div>
      </div>
    </div>
  );
}
