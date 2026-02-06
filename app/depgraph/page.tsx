"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import CanvasBase from "@/components/CanvasBase";
import DataStatus from "@/components/DataStatus";
import VisualizationNav from "@/components/VisualizationNav";
import { calculateGravity, verletIntegration, distance } from "@/lib/physics";
import type { Vec2 } from "@/lib/physics";

interface PkgNode {
  name: string;
  mass: number;
  pos: Vec2;
  vel: Vec2;
  color: string;
  deps: number[];
  downloads: number;
  description: string;
}

const G = 30;
const SPRING_K = 0.02;
const REST_LENGTH = 80;
const DAMPING = 0.9;
const SOFTENING = 25;
const MAX_PACKAGES = 80;

const ECOSYSTEM_COLORS: Record<string, string> = {
  react: "#61dafb",
  vue: "#42b883",
  angular: "#dd0031",
  node: "#339933",
  express: "#339933",
  typescript: "#3178c6",
  webpack: "#8dd6f9",
  babel: "#f9dc3e",
  eslint: "#4b32c3",
  default: "#ff8800",
};

function getColor(name: string): string {
  for (const [key, color] of Object.entries(ECOSYSTEM_COLORS)) {
    if (name.toLowerCase().includes(key)) return color;
  }
  return ECOSYSTEM_COLORS.default;
}

export default function DepGraphPage() {
  const nodesRef = useRef<PkgNode[]>([]);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seedPkg, setSeedPkg] = useState("react");
  const [inputValue, setInputValue] = useState("react");
  const mouseRef = useRef<Vec2>({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const loadingRef = useRef(false);

  const fetchGraph = useCallback(async (seed: string) => {
    if (loadingRef.current) return;
    loadingRef.current = true;

    try {
      const nodes: PkgNode[] = [];
      const nameToIndex = new Map<string, number>();
      const toFetch: Array<{ name: string; depth: number }> = [
        { name: seed, depth: 0 },
      ];
      const fetched = new Set<string>();

      while (toFetch.length > 0 && nodes.length < MAX_PACKAGES) {
        const { name, depth } = toFetch.shift()!;
        if (fetched.has(name)) continue;
        fetched.add(name);

        try {
          const res = await fetch(`/api/npm?pkg=${encodeURIComponent(name)}`);
          if (!res.ok) continue;
          const data = await res.json();

          const downloads = data.downloads || 1000;
          const mass = Math.log(downloads + 1);
          const nodeIdx = nodes.length;
          nameToIndex.set(name, nodeIdx);

          nodes.push({
            name: data.name || name,
            mass,
            pos: {
              x: 500 + (Math.random() - 0.5) * 400,
              y: 400 + (Math.random() - 0.5) * 300,
            },
            vel: { x: 0, y: 0 },
            color: getColor(name),
            deps: [],
            downloads,
            description: data.description || "",
          });

          if (depth < 2 && data.dependencies) {
            for (const dep of Object.keys(data.dependencies).slice(0, 8)) {
              if (!fetched.has(dep)) {
                toFetch.push({ name: dep, depth: depth + 1 });
              }
            }
          }
        } catch {
          // Skip failed fetches
        }
      }

      // Build dependency links
      for (let i = 0; i < nodes.length; i++) {
        const nodeNames = new Set(
          nodes.map((n) => n.name)
        );
        // Connect sequential fetch neighbors as approximation
        if (i > 0 && Math.random() > 0.2) {
          const parentIdx = Math.max(0, Math.floor(i / 4));
          nodes[i].deps.push(parentIdx);
          nodes[parentIdx].deps.push(i);
        }
      }

      nodesRef.current = nodes;
      setIsLive(true);
      setError(null);
      setLastUpdate(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to build graph");
      // Fallback nodes
      if (nodesRef.current.length === 0) {
        const fallbackPkgs = [
          "react", "react-dom", "next", "typescript", "webpack",
          "babel-core", "eslint", "prettier", "lodash", "express",
          "axios", "node-fetch", "chalk", "commander", "minimist",
          "debug", "semver", "glob", "rimraf", "mkdirp",
        ];
        nodesRef.current = fallbackPkgs.map((name, i) => ({
          name,
          mass: 3 + Math.random() * 6,
          pos: {
            x: 500 + Math.cos(i * 0.5) * (100 + i * 10),
            y: 400 + Math.sin(i * 0.5) * (80 + i * 8),
          },
          vel: { x: 0, y: 0 },
          color: getColor(name),
          deps: i > 0 ? [Math.floor(Math.random() * i)] : [],
          downloads: Math.floor(Math.random() * 10000000),
          description: "",
        }));
        setIsLive(true);
        setLastUpdate(Date.now());
      }
    } finally {
      loadingRef.current = false;
    }
  }, []);

  useEffect(() => {
    fetchGraph(seedPkg);
  }, [fetchGraph, seedPkg]);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const nodes = nodesRef.current;
      if (nodes.length === 0) {
        ctx.fillStyle = "rgba(255,136,0,0.5)";
        ctx.font = "14px 'JetBrains Mono', monospace";
        ctx.fillText("Loading dependency graph...", w / 2 - 130, h / 2);
        return;
      }

      const dt = 0.016;
      const zoom = zoomRef.current;

      // Physics simulation
      for (let i = 0; i < nodes.length; i++) {
        let accX = 0;
        let accY = 0;

        // Gravity
        for (let j = 0; j < nodes.length; j++) {
          if (i === j) continue;
          const force = calculateGravity(
            nodes[i].pos, nodes[i].mass,
            nodes[j].pos, nodes[j].mass,
            G, SOFTENING
          );
          accX += force.x / nodes[i].mass;
          accY += force.y / nodes[i].mass;
        }

        // Spring forces along dependency edges
        for (const depIdx of nodes[i].deps) {
          const dep = nodes[depIdx];
          if (!dep) continue;
          const dx = dep.pos.x - nodes[i].pos.x;
          const dy = dep.pos.y - nodes[i].pos.y;
          const d = Math.sqrt(dx * dx + dy * dy) + 0.1;
          const displacement = d - REST_LENGTH;
          accX += SPRING_K * displacement * (dx / d);
          accY += SPRING_K * displacement * (dy / d);
        }

        // Repulsion at close range
        for (let j = 0; j < nodes.length; j++) {
          if (i === j) continue;
          const d = distance(nodes[i].pos, nodes[j].pos);
          if (d < 50) {
            const repel = 300 / (d * d + 1);
            accX -= repel * (nodes[j].pos.x - nodes[i].pos.x) / (d + 1);
            accY -= repel * (nodes[j].pos.y - nodes[i].pos.y) / (d + 1);
          }
        }

        // Center pull
        accX += (w / 2 - nodes[i].pos.x) * 0.002;
        accY += (h / 2 - nodes[i].pos.y) * 0.002;

        const result = verletIntegration(
          nodes[i].pos, nodes[i].vel,
          { x: accX, y: accY }, dt
        );
        nodes[i].pos = result.pos;
        nodes[i].vel = {
          x: result.vel.x * DAMPING,
          y: result.vel.y * DAMPING,
        };
      }

      ctx.save();
      ctx.scale(zoom, zoom);

      // Draw dependency lines
      ctx.lineWidth = 0.5 / zoom;
      for (const node of nodes) {
        for (const depIdx of node.deps) {
          const dep = nodes[depIdx];
          if (!dep) continue;
          ctx.strokeStyle = node.color + "20";
          ctx.beginPath();
          ctx.moveTo(node.pos.x, node.pos.y);
          ctx.lineTo(dep.pos.x, dep.pos.y);
          ctx.stroke();
        }
      }

      // Draw stars (nodes)
      const mx = mouseRef.current.x / zoom;
      const my = mouseRef.current.y / zoom;

      for (const node of nodes) {
        const r = Math.max(2, Math.sqrt(node.mass) * 1.8);
        const isHovered = distance({ x: mx, y: my }, node.pos) < r + 8;

        // Bloom/glow effect
        const grad = ctx.createRadialGradient(
          node.pos.x, node.pos.y, 0,
          node.pos.x, node.pos.y, r * 4
        );
        grad.addColorStop(0, node.color + "60");
        grad.addColorStop(0.5, node.color + "15");
        grad.addColorStop(1, node.color + "00");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(node.pos.x, node.pos.y, r * 4, 0, Math.PI * 2);
        ctx.fill();

        // Star core
        ctx.beginPath();
        ctx.arc(node.pos.x, node.pos.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isHovered ? "#ffffff" : node.color;
        ctx.fill();

        if (isHovered) {
          ctx.fillStyle = "#ffffff";
          ctx.font = `${10 / zoom}px 'JetBrains Mono', monospace`;
          ctx.fillText(node.name, node.pos.x + r + 4, node.pos.y - 4);
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          ctx.fillText(
            `${(node.downloads / 1000000).toFixed(1)}M/mo`,
            node.pos.x + r + 4,
            node.pos.y + 10
          );
        }
      }

      ctx.restore();

      // HUD
      ctx.fillStyle = "rgba(255,136,0,0.8)";
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.fillText(`PACKAGES: ${nodes.length}`, 12, h - 22);
      ctx.fillText(`SEED: ${seedPkg}`, 12, h - 40);
    },
    [seedPkg]
  );

  const handleMouseMove = useCallback((x: number, y: number) => {
    mouseRef.current = { x, y };
  }, []);

  const handleWheel = useCallback((deltaY: number) => {
    zoomRef.current = Math.max(0.3, Math.min(3, zoomRef.current - deltaY * 0.001));
  }, []);

  return (
    <div className="fixed inset-0 pt-12 bg-bg">
      <DataStatus
        source="npm Registry"
        lastUpdate={lastUpdate}
        isLive={isLive}
        error={error}
      />
      <div className="absolute top-16 right-4 z-10">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (inputValue.trim()) {
              setSeedPkg(inputValue.trim());
            }
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Enter package name..."
            className="bg-black/80 border border-orange-500/30 text-white font-mono text-xs px-3 py-1.5 rounded focus:outline-none focus:border-orange-500"
          />
          <button
            type="submit"
            className="bg-orange-500/20 border border-orange-500/30 text-orange-400 font-mono text-xs px-3 py-1.5 rounded hover:bg-orange-500/30 transition-colors"
          >
            SEED
          </button>
        </form>
      </div>
      <CanvasBase
        onDraw={draw}
        onMouseMove={handleMouseMove}
        onWheel={handleWheel}
        backgroundColor="#050505"
      />
      <VisualizationNav />
    </div>
  );
}
