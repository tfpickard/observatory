"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import CanvasBase from "@/components/CanvasBase";
import DataStatus from "@/components/DataStatus";
import VisualizationNav from "@/components/VisualizationNav";
import { calculateGravity, verletIntegration, distance } from "@/lib/physics";
import type { Vec2 } from "@/lib/physics";

interface WikiNode {
  title: string;
  mass: number;
  pos: Vec2;
  vel: Vec2;
  color: string;
  links: number[];
}

const G = 50;
const DAMPING = 0.92;
const SOFTENING = 20;
const MAX_NODES = 60;

const NODE_COLORS = [
  "#00ff88",
  "#00dd66",
  "#44ff44",
  "#88ffaa",
  "#22ff99",
  "#00ffcc",
  "#66ff66",
  "#00ff55",
];

export default function WikiGravityPage() {
  const nodesRef = useRef<WikiNode[]>([]);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nodeCount, setNodeCount] = useState(0);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const mouseRef = useRef<Vec2>({ x: 0, y: 0 });
  const offsetRef = useRef<Vec2>({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const loadingRef = useRef(false);

  const fetchGraph = useCallback(async (seedTitle?: string) => {
    if (loadingRef.current) return;
    loadingRef.current = true;

    try {
      // Get random article or use seed
      let startTitle = seedTitle;
      if (!startTitle) {
        const res = await fetch(
          "https://en.wikipedia.org/api/rest_v1/page/random/summary"
        );
        if (!res.ok) throw new Error("Failed to fetch random article");
        const data = await res.json();
        startTitle = data.title;
      }

      const nodes: WikiNode[] = [];
      const titleToIndex = new Map<string, number>();
      const toFetch: string[] = [startTitle!];
      const fetched = new Set<string>();

      while (toFetch.length > 0 && nodes.length < MAX_NODES) {
        const title = toFetch.shift()!;
        if (fetched.has(title)) continue;
        fetched.add(title);

        try {
          const res = await fetch(
            `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`
          );
          if (!res.ok) continue;
          const summary = await res.json();

          const mass = 3 + Math.random() * 8;
          const nodeIdx = nodes.length;
          titleToIndex.set(title, nodeIdx);

          nodes.push({
            title: summary.title || title,
            mass,
            pos: {
              x: 400 + (Math.random() - 0.5) * 300,
              y: 400 + (Math.random() - 0.5) * 300,
            },
            vel: { x: 0, y: 0 },
            color: NODE_COLORS[nodeIdx % NODE_COLORS.length],
            links: [],
          });

          // Extract links from description
          if (summary.extract) {
            // Use related topics to find links
            const linksRes = await fetch(
              `https://en.wikipedia.org/api/rest_v1/page/related/${encodeURIComponent(title)}`
            );
            if (linksRes.ok) {
              const linksData = await linksRes.json();
              const pages = linksData.pages || [];
              for (const page of pages.slice(0, 5)) {
                if (!fetched.has(page.title) && toFetch.length < 80) {
                  toFetch.push(page.title);
                }
              }
            }
          }
        } catch {
          // Skip failed fetches
        }

        setNodeCount(nodes.length);
        setLastUpdate(Date.now());
      }

      // Build links
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          // Connect nearby nodes in fetch order
          if (Math.abs(i - j) <= 5 && Math.random() > 0.3) {
            nodes[i].links.push(j);
            nodes[j].links.push(i);
          }
        }
      }

      nodesRef.current = nodes;
      setIsLive(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to build graph");
      // Generate fallback nodes
      if (nodesRef.current.length === 0) {
        const fallbackTitles = [
          "Physics", "Mathematics", "Computer Science", "Philosophy",
          "Biology", "Chemistry", "History", "Art", "Music", "Literature",
          "Astronomy", "Geology", "Psychology", "Economics", "Linguistics",
          "Engineering", "Medicine", "Ecology", "Sociology", "Politics",
        ];
        nodesRef.current = fallbackTitles.map((title, i) => ({
          title,
          mass: 3 + Math.random() * 8,
          pos: {
            x: 400 + Math.cos(i * 0.31) * (80 + Math.random() * 150),
            y: 400 + Math.sin(i * 0.31) * (80 + Math.random() * 150),
          },
          vel: { x: 0, y: 0 },
          color: NODE_COLORS[i % NODE_COLORS.length],
          links: i > 0 ? [Math.floor(Math.random() * i)] : [],
        }));
        setNodeCount(nodesRef.current.length);
        setIsLive(true);
        setLastUpdate(Date.now());
      }
    } finally {
      loadingRef.current = false;
    }
  }, []);

  useEffect(() => {
    fetchGraph();
  }, [fetchGraph]);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const nodes = nodesRef.current;
      if (nodes.length === 0) {
        ctx.fillStyle = "rgba(0,255,0,0.5)";
        ctx.font = "14px 'JetBrains Mono', monospace";
        ctx.fillText("Loading Wikipedia graph...", w / 2 - 120, h / 2);
        return;
      }

      const dt = 0.016;
      const zoom = zoomRef.current;
      const offset = offsetRef.current;

      // N-body gravity simulation
      for (let i = 0; i < nodes.length; i++) {
        let accX = 0;
        let accY = 0;

        for (let j = 0; j < nodes.length; j++) {
          if (i === j) continue;
          const force = calculateGravity(
            nodes[i].pos,
            nodes[i].mass,
            nodes[j].pos,
            nodes[j].mass,
            G,
            SOFTENING
          );
          accX += force.x / nodes[i].mass;
          accY += force.y / nodes[i].mass;
        }

        // Repulsion at close range
        for (let j = 0; j < nodes.length; j++) {
          if (i === j) continue;
          const d = distance(nodes[i].pos, nodes[j].pos);
          if (d < 40) {
            const repel = 500 / (d * d + 1);
            accX -= repel * (nodes[j].pos.x - nodes[i].pos.x) / (d + 1);
            accY -= repel * (nodes[j].pos.y - nodes[i].pos.y) / (d + 1);
          }
        }

        // Center pull
        const cx = w / 2, cy = h / 2;
        accX += (cx - nodes[i].pos.x) * 0.001;
        accY += (cy - nodes[i].pos.y) * 0.001;

        const result = verletIntegration(
          nodes[i].pos,
          nodes[i].vel,
          { x: accX, y: accY },
          dt
        );
        nodes[i].pos = result.pos;
        nodes[i].vel = {
          x: result.vel.x * DAMPING,
          y: result.vel.y * DAMPING,
        };
      }

      // Apply transform
      ctx.save();
      ctx.translate(offset.x, offset.y);
      ctx.scale(zoom, zoom);

      // Draw edges
      ctx.strokeStyle = "rgba(0,255,0,0.08)";
      ctx.lineWidth = 0.5 / zoom;
      for (const node of nodes) {
        for (const linkIdx of node.links) {
          const target = nodes[linkIdx];
          if (target) {
            ctx.beginPath();
            ctx.moveTo(node.pos.x, node.pos.y);
            ctx.lineTo(target.pos.x, target.pos.y);
            ctx.stroke();
          }
        }
      }

      // Draw nodes
      let hovered: string | null = null;
      const mx = (mouseRef.current.x - offset.x) / zoom;
      const my = (mouseRef.current.y - offset.y) / zoom;

      for (const node of nodes) {
        const r = Math.sqrt(node.mass) * 2;
        const d = distance({ x: mx, y: my }, node.pos);
        const isHovered = d < r + 5;
        if (isHovered) hovered = node.title;

        // Glow
        const grad = ctx.createRadialGradient(
          node.pos.x, node.pos.y, 0,
          node.pos.x, node.pos.y, r * 3
        );
        grad.addColorStop(0, node.color + "40");
        grad.addColorStop(1, node.color + "00");
        ctx.fillStyle = grad;
        ctx.fillRect(node.pos.x - r * 3, node.pos.y - r * 3, r * 6, r * 6);

        // Node
        ctx.beginPath();
        ctx.arc(node.pos.x, node.pos.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isHovered ? "#ffffff" : node.color;
        ctx.fill();

        if (isHovered) {
          ctx.fillStyle = "#ffffff";
          ctx.font = `${11 / zoom}px 'JetBrains Mono', monospace`;
          ctx.fillText(node.title, node.pos.x + r + 5, node.pos.y + 4);
        }
      }

      ctx.restore();
      setHoveredNode(hovered);

      // HUD
      ctx.fillStyle = "rgba(0,255,0,0.8)";
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.fillText(`NODES: ${nodes.length}`, 12, h - 22);
      ctx.fillText("CLICK NODE TO RESEED | SCROLL TO ZOOM", 12, h - 40);
    },
    []
  );

  const handleMouseMove = useCallback((x: number, y: number) => {
    mouseRef.current = { x, y };
  }, []);

  const handleMouseDown = useCallback(
    (x: number, y: number) => {
      const zoom = zoomRef.current;
      const offset = offsetRef.current;
      const mx = (x - offset.x) / zoom;
      const my = (y - offset.y) / zoom;

      for (const node of nodesRef.current) {
        const r = Math.sqrt(node.mass) * 2;
        if (distance({ x: mx, y: my }, node.pos) < r + 5) {
          fetchGraph(node.title);
          return;
        }
      }
    },
    [fetchGraph]
  );

  const handleWheel = useCallback((deltaY: number) => {
    zoomRef.current = Math.max(
      0.3,
      Math.min(3, zoomRef.current - deltaY * 0.001)
    );
  }, []);

  return (
    <div className="fixed inset-0 pt-12 bg-bg">
      <DataStatus
        source="Wikipedia REST API"
        lastUpdate={lastUpdate}
        isLive={isLive}
        error={error}
      />
      <CanvasBase
        onDraw={draw}
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onWheel={handleWheel}
        backgroundColor="#0a0a0a"
      />
      <VisualizationNav />
    </div>
  );
}
