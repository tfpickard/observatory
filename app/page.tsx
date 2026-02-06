"use client";

import { useCallback, useEffect, useState } from "react";
import VisualizationCard from "@/components/VisualizationCard";
import Starfield from "@/components/Starfield";
import { PROJECT_COLORS } from "@/lib/color";

const projects = [
  {
    title: "PACKET ENTROPY",
    description: "Internet traffic entropy as a chaotic particle field",
    href: "/entropy",
    color: PROJECT_COLORS.entropy,
    tag: "PHYSICS",
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      for (let i = 0; i < 80; i++) {
        const x = ((Math.sin(i * 0.7 + s * 0.5) + 1) / 2) * w;
        const y = ((Math.cos(i * 1.1 + s * 0.3) + 1) / 2) * h;
        const r = 1.5 + Math.sin(i + s) * 0.8;
        const speed = Math.abs(Math.cos(i * 0.3 + s * 0.7));

        // Glow effect for faster particles
        if (speed > 0.6) {
          const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
          glow.addColorStop(0, `rgba(0,255,255,${speed * 0.15})`);
          glow.addColorStop(1, "transparent");
          ctx.fillStyle = glow;
          ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
        }

        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        // Blue->cyan->yellow by speed
        const hue = 180 + speed * 60;
        ctx.fillStyle = `hsla(${hue},100%,${50 + speed * 30}%,${0.4 + speed * 0.4})`;
        ctx.fill();
      }
    },
  },
  {
    title: "BLOCKCHAIN MEMBRANE",
    description: "Bitcoin mempool as a vibrating 2D wave membrane",
    href: "/membrane",
    color: PROJECT_COLORS.membrane,
    tag: "CRYPTO",
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      const res = 24;
      const cw = w / res;
      const ch = h / res;
      for (let i = 0; i < res; i++) {
        for (let j = 0; j < res; j++) {
          const v = Math.sin(i * 0.5 + s * 2) * Math.cos(j * 0.5 + s * 1.5) * 0.5;
          const v2 = Math.sin(i * 0.3 - s * 1.2) * Math.cos(j * 0.7 + s * 0.8) * 0.3;
          const combined = v + v2;
          const hue = combined > 0 ? 280 + combined * 40 : 240 + combined * 40;
          const light = 15 + Math.abs(combined) * 70;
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
    tag: "SIGNAL",
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      const sources = [
        { x: w * 0.3 + Math.sin(s * 0.5) * 10, y: h * 0.4 + Math.cos(s * 0.3) * 8 },
        { x: w * 0.7 + Math.cos(s * 0.4) * 12, y: h * 0.6 + Math.sin(s * 0.6) * 6 },
        { x: w * 0.5 + Math.sin(s * 0.7) * 8, y: h * 0.2 + Math.cos(s * 0.5) * 10 },
        { x: w * 0.2 + Math.cos(s * 0.3) * 6, y: h * 0.8 + Math.sin(s * 0.4) * 8 },
      ];
      const res = 6;
      for (let x = 0; x < w; x += res) {
        for (let y = 0; y < h; y += res) {
          let val = 0;
          for (const src of sources) {
            const d = Math.sqrt((x - src.x) ** 2 + (y - src.y) ** 2);
            val += Math.sin(d * 0.08 - s * 3);
          }
          const intensity = (val / sources.length + 1) / 2;
          ctx.fillStyle = `rgba(${Math.floor(intensity * 40)},${Math.floor(intensity * 180 + 20)},${Math.floor(intensity * 255)},0.9)`;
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
    tag: "GRAPH",
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      const nodes = Array.from({ length: 16 }, (_, i) => ({
        x: w / 2 + Math.cos(i * 0.52 + s * 0.3) * (25 + i * 7),
        y: h / 2 + Math.sin(i * 0.73 + s * 0.2) * (18 + i * 5),
        r: 2 + (i % 4),
      }));

      // Draw edges with gradient
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          if (Math.abs(i - j) < 4) {
            const dx = nodes[j].x - nodes[i].x;
            const dy = nodes[j].y - nodes[i].y;
            const d = Math.sqrt(dx * dx + dy * dy);
            const alpha = Math.max(0.02, 0.15 - d / 500);
            ctx.strokeStyle = `rgba(0,255,0,${alpha})`;
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }
      for (const n of nodes) {
        const glow = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 4);
        glow.addColorStop(0, "rgba(0,255,0,0.2)");
        glow.addColorStop(1, "transparent");
        ctx.fillStyle = glow;
        ctx.fillRect(n.x - n.r * 4, n.y - n.r * 4, n.r * 8, n.r * 8);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,255,0,0.7)";
        ctx.fill();
      }
    },
  },
  {
    title: "DEPENDENCY CONSTELLATION",
    description: "npm package dependencies as a stellar gravitational system",
    href: "/depgraph",
    color: PROJECT_COLORS.depgraph,
    tag: "NETWORK",
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      for (let i = 0; i < 18; i++) {
        const x = w / 2 + Math.cos(i * 0.8 + s * 0.2) * (18 + i * 6);
        const y = h / 2 + Math.sin(i * 1.1 + s * 0.15) * (12 + i * 4);
        const r = 1 + (i % 3) * 1.5;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
        grad.addColorStop(0, "rgba(255,136,0,0.6)");
        grad.addColorStop(0.5, "rgba(255,136,0,0.1)");
        grad.addColorStop(1, "rgba(255,136,0,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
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
    tag: "GEOPHYSICS",
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      ctx.fillStyle = "#0a1525";
      ctx.fillRect(0, 0, w, h);
      // Faint coordinate grid
      ctx.strokeStyle = "rgba(255,50,50,0.06)";
      ctx.lineWidth = 0.5;
      for (let x = 0; x < w; x += w / 6) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += h / 4) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      const quakes = [
        { x: w * 0.35, y: h * 0.4 },
        { x: w * 0.7, y: h * 0.6 },
        { x: w * 0.5, y: h * 0.75 },
      ];
      for (const q of quakes) {
        for (let ring = 0; ring < 5; ring++) {
          const radius = ((s * 20 + ring * 12) % 60) + 5;
          const alpha = Math.max(0, 1 - radius / 60);
          ctx.beginPath();
          ctx.arc(q.x, q.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,80,50,${alpha * 0.4})`;
          ctx.lineWidth = 1.5 * alpha;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(q.x, q.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,80,50,${0.6 + Math.sin(s * 3) * 0.3})`;
        ctx.fill();
      }
    },
  },
];

const TYPING_PHRASES = [
  "exploring physics simulations in real-time",
  "visualizing network dynamics across the web",
  "mapping the digital world through data",
  "observing algorithmic patterns emerge",
];

export default function Home() {
  const [typingText, setTypingText] = useState("");
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [mounted, setMounted] = useState(false);

  const renderPreview = useCallback(
    (idx: number) => projects[idx].preview,
    []
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Typing effect
  useEffect(() => {
    const phrase = TYPING_PHRASES[phraseIdx];
    const speed = isDeleting ? 25 : 50;
    const delay = !isDeleting && charIdx === phrase.length ? 2500 : speed;

    const timer = setTimeout(() => {
      if (!isDeleting && charIdx < phrase.length) {
        setCharIdx(charIdx + 1);
        setTypingText(phrase.slice(0, charIdx + 1));
      } else if (!isDeleting && charIdx === phrase.length) {
        setIsDeleting(true);
      } else if (isDeleting && charIdx > 0) {
        setCharIdx(charIdx - 1);
        setTypingText(phrase.slice(0, charIdx - 1));
      } else {
        setIsDeleting(false);
        setPhraseIdx((phraseIdx + 1) % TYPING_PHRASES.length);
        setCharIdx(0);
        setTypingText("");
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [charIdx, isDeleting, phraseIdx]);

  return (
    <div className="relative min-h-screen bg-bg scanlines crt-vignette noise">
      <Starfield />

      <div className="relative z-10 pt-12 min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          {/* Hero Section */}
          <div className="text-center mb-20">
            {/* Observatory rings decoration */}
            <div className="relative inline-block mb-8">
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div
                  className="w-32 h-32 rounded-full border border-cyan-500/10 animate-spin-slow"
                />
              </div>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div
                  className="w-44 h-44 rounded-full border border-cyan-500/5 animate-spin-slower"
                  style={{ borderStyle: "dashed" }}
                />
              </div>
              <div className="relative py-8">
                <h1 className="font-mono text-4xl sm:text-5xl lg:text-6xl font-bold tracking-wider text-shimmer leading-tight">
                  ALGORITHMIC
                  <br />
                  OBSERVATORY
                </h1>
              </div>
            </div>

            <div className="h-8 flex items-center justify-center">
              <p className="font-mono text-sm text-gray-500 max-w-xl mx-auto">
                {mounted ? typingText : TYPING_PHRASES[0]}
                <span className="typing-cursor" />
              </p>
            </div>

            {/* Stats bar */}
            <div className="mt-10 flex items-center justify-center gap-8 font-mono text-[10px] tracking-widest text-gray-600 uppercase">
              <span className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-pulse" />
                {projects.length} live feeds
              </span>
              <span className="hidden sm:inline text-gray-800">|</span>
              <span className="hidden sm:inline">real-time physics</span>
              <span className="hidden sm:inline text-gray-800">|</span>
              <span className="hidden sm:inline">canvas rendering</span>
            </div>
          </div>

          {/* Visualization Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {projects.map((project, i) => (
              <div
                key={project.href}
                className="animate-fade-in-up"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <VisualizationCard
                  title={project.title}
                  description={project.description}
                  href={project.href}
                  color={project.color}
                  tag={project.tag}
                  drawPreview={renderPreview(i)}
                />
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="text-center mt-20 font-mono text-[10px] text-gray-700 space-y-2">
            <div className="flex items-center justify-center gap-4">
              <span>NEXT.JS</span>
              <span className="text-gray-800">/</span>
              <span>CANVAS API</span>
              <span className="text-gray-800">/</span>
              <span>LIVE DATA</span>
              <span className="text-gray-800">/</span>
              <span>TYPESCRIPT</span>
            </div>
            <p className="text-gray-800">
              Press [ESC] to return home from any visualization
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
