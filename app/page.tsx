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
      ctx.strokeStyle = "rgba(255,50,50,0.15)";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(w * 0.1, h * 0.15, w * 0.8, h * 0.7);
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
  // === NEW VISUALIZATIONS ===
  {
    title: "BARYCENTER DANCE",
    description: "Solar system center of mass revealing the Sun's wobble",
    href: "/barycenter",
    color: PROJECT_COLORS.barycenter,
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      ctx.fillStyle = "#050510";
      ctx.fillRect(0, 0, w, h);
      // Sun
      const sunGrad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, 12);
      sunGrad.addColorStop(0, "rgba(255,230,150,1)");
      sunGrad.addColorStop(0.5, "rgba(255,180,50,0.5)");
      sunGrad.addColorStop(1, "rgba(255,100,0,0)");
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 12, 0, Math.PI * 2);
      ctx.fill();
      // Orbiting planets
      const planets = [
        { r: 25, speed: 3, size: 1.5, color: "rgba(100,150,255,0.8)" },
        { r: 40, speed: 1.2, size: 2, color: "rgba(255,200,100,0.8)" },
        { r: 60, speed: 0.4, size: 4, color: "rgba(210,170,120,0.8)" },
        { r: 78, speed: 0.2, size: 3, color: "rgba(230,210,170,0.8)" },
      ];
      for (const p of planets) {
        ctx.strokeStyle = `${p.color.replace("0.8", "0.08")}`;
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, p.r, 0, Math.PI * 2);
        ctx.stroke();
        const x = w / 2 + Math.cos(s * p.speed) * p.r;
        const y = h / 2 + Math.sin(s * p.speed) * p.r;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      // Barycenter crosshair
      const bx = w / 2 + Math.cos(s * 0.4) * 3;
      const by = h / 2 + Math.sin(s * 0.4) * 2;
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(bx - 4, by); ctx.lineTo(bx + 4, by);
      ctx.moveTo(bx, by - 4); ctx.lineTo(bx, by + 4);
      ctx.stroke();
    },
  },
  {
    title: "ISS ORBITAL DECAY",
    description: "Real-time ISS tracking with atmospheric drag visualization",
    href: "/issdecay",
    color: PROJECT_COLORS.issdecay,
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      ctx.fillStyle = "#0a1525";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(0,200,255,0.1)";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(w * 0.05, h * 0.1, w * 0.9, h * 0.8);
      // Orbital trace
      ctx.strokeStyle = "rgba(0,200,255,0.5)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 100; i++) {
        const x = (i / 100) * w;
        const y = h / 2 + Math.sin(i * 0.12 + s) * h * 0.25;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      // ISS dot
      const ix = ((s * 30) % w);
      const iy = h / 2 + Math.sin(ix * 0.12 / w * 100 + s) * h * 0.25;
      const issGrad = ctx.createRadialGradient(ix, iy, 0, ix, iy, 8);
      issGrad.addColorStop(0, "rgba(255,255,200,0.9)");
      issGrad.addColorStop(1, "rgba(0,200,255,0)");
      ctx.fillStyle = issGrad;
      ctx.beginPath();
      ctx.arc(ix, iy, 8, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    title: "GLOBAL LIGHTNING",
    description: "Procedural lightning strikes with fractal branching",
    href: "/lightning",
    color: PROJECT_COLORS.lightning,
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      ctx.fillStyle = "#0c0e14";
      ctx.fillRect(0, 0, w, h);
      // Simple continent hint
      ctx.fillStyle = "rgba(25,30,40,0.6)";
      ctx.fillRect(w * 0.05, h * 0.15, w * 0.25, h * 0.4);
      ctx.fillRect(w * 0.35, h * 0.1, w * 0.2, h * 0.5);
      ctx.fillRect(w * 0.6, h * 0.1, w * 0.35, h * 0.5);
      // Lightning bolts
      const bolts = [
        { x: w * 0.2, y: h * 0.3 },
        { x: w * 0.55, y: h * 0.4 },
        { x: w * 0.8, y: h * 0.25 },
      ];
      for (let bi = 0; bi < bolts.length; bi++) {
        const phase = (s * 2 + bi * 1.3) % 3;
        if (phase > 1.5) continue;
        const alpha = Math.max(0, 1 - phase);
        const b = bolts[bi];
        ctx.strokeStyle = `rgba(150,180,255,${alpha})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        let bx = b.x, by = b.y - 20;
        ctx.moveTo(bx, by);
        for (let seg = 0; seg < 5; seg++) {
          bx += (Math.random() - 0.5) * 12;
          by += 8;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        // Flash
        if (phase < 0.3) {
          const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 15);
          grad.addColorStop(0, `rgba(200,220,255,${(0.3 - phase) * 2})`);
          grad.addColorStop(1, "rgba(200,220,255,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
  },
  {
    title: "SUBMARINE CABLES",
    description: "Data packets flowing through undersea fiber optic networks",
    href: "/cables",
    color: PROJECT_COLORS.cables,
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      ctx.fillStyle = "#050a18";
      ctx.fillRect(0, 0, w, h);
      // Continents
      ctx.fillStyle = "rgba(15,20,35,0.8)";
      ctx.fillRect(w * 0.02, h * 0.15, w * 0.18, h * 0.35);
      ctx.fillRect(w * 0.32, h * 0.1, w * 0.18, h * 0.45);
      ctx.fillRect(w * 0.55, h * 0.1, w * 0.3, h * 0.4);
      // Cables
      const cables = [
        { x1: w * 0.2, y1: h * 0.3, x2: w * 0.32, y2: h * 0.25 },
        { x1: w * 0.5, y1: h * 0.35, x2: w * 0.55, y2: h * 0.3 },
        { x1: w * 0.2, y1: h * 0.5, cx: w * 0.4, cy: h * 0.65, x2: w * 0.85, y2: h * 0.3 },
      ];
      for (const c of cables) {
        ctx.strokeStyle = "rgba(50,100,200,0.3)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(c.x1, c.y1);
        ctx.lineTo(c.x2, c.y2);
        ctx.stroke();
        // Packets
        for (let p = 0; p < 3; p++) {
          const prog = ((s * 0.3 + p * 0.33) % 1);
          const px = c.x1 + (c.x2 - c.x1) * prog;
          const py = c.y1 + (c.y2 - c.y1) * prog;
          const grad = ctx.createRadialGradient(px, py, 0, px, py, 4);
          grad.addColorStop(0, "rgba(100,180,255,0.8)");
          grad.addColorStop(1, "rgba(100,180,255,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Hubs
      const hubs = [{ x: w * 0.2, y: h * 0.3 }, { x: w * 0.5, y: h * 0.35 }, { x: w * 0.85, y: h * 0.3 }];
      for (const hub of hubs) {
        ctx.fillStyle = "rgba(100,200,255,0.7)";
        ctx.beginPath();
        ctx.arc(hub.x, hub.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  {
    title: "EXOPLANET TRANSITS",
    description: "Transit lightcurves as a visual and audio symphony",
    href: "/exoplanets",
    color: PROJECT_COLORS.exoplanets,
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      ctx.fillStyle = "#08060f";
      ctx.fillRect(0, 0, w, h);
      const colors = ["#ff6644", "#44ccdd", "#44bb88", "#aa9977", "#bb66ff"];
      for (let track = 0; track < 5; track++) {
        const ty = 15 + track * (h - 20) / 5;
        ctx.strokeStyle = `${colors[track]}55`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x < w; x += 2) {
          const phase = ((x / w + s * 0.05 * (track + 1)) % 1);
          let brightness = 1;
          if (Math.abs(phase - 0.5) < 0.08) {
            brightness = 1 - (1 - Math.abs(phase - 0.5) / 0.08) * 0.3;
          }
          const y = ty - (brightness - 0.85) * 50;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    },
  },
  {
    title: "REDDIT TENSOR FIELD",
    description: "Semantic clustering of Reddit posts as a flowing particle field",
    href: "/redditfield",
    color: PROJECT_COLORS.redditfield,
    preview: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = t / 1000;
      const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.6);
      bgGrad.addColorStop(0, "#100a20");
      bgGrad.addColorStop(1, "#060410");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
      // Attractor dots
      const attractors = [
        { x: w * 0.3, y: h * 0.35, color: "#00ccff" },
        { x: w * 0.7, y: h * 0.3, color: "#44dd88" },
        { x: w * 0.5, y: h * 0.65, color: "#ff4488" },
        { x: w * 0.2, y: h * 0.7, color: "#ffcc00" },
        { x: w * 0.8, y: h * 0.6, color: "#cc88ff" },
      ];
      for (const a of attractors) {
        const grad = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, 12);
        grad.addColorStop(0, `${a.color}55`);
        grad.addColorStop(1, `${a.color}00`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `${a.color}aa`;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Flowing particles
      for (let i = 0; i < 40; i++) {
        const px = ((Math.sin(i * 0.8 + s * 0.3) + 1) / 2) * w;
        const py = ((Math.cos(i * 1.2 + s * 0.2) + 1) / 2) * h;
        ctx.fillStyle = `rgba(150,100,220,${0.2 + Math.sin(i + s) * 0.1})`;
        ctx.beginPath();
        ctx.arc(px, py, 1, 0, Math.PI * 2);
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
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="font-mono text-3xl font-bold tracking-wider mb-3 text-glow-cyan text-neon-cyan">
            ALGORITHMIC OBSERVATORY
          </h1>
          <p className="font-mono text-sm text-gray-500 max-w-2xl mx-auto">
            12 live data visualizations exploring celestial mechanics, earth systems,
            network topology, data physics, and social dynamics in real-time.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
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
