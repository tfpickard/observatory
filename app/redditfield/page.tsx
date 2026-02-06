"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import CanvasBase from "@/components/CanvasBase";
import DataStatus from "@/components/DataStatus";
import { computeTfIdf, tsne2D } from "@/lib/nlp";

interface Post {
  title: string;
  score: number;
  num_comments: number;
  permalink: string;
  subreddit: string;
  x: number;
  y: number;
}

interface FieldParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

const SUBREDDIT_COLORS: Record<string, string> = {
  technology: "#00ccff",
  science: "#44dd88",
  programming: "#ff8844",
  gaming: "#ff4488",
  worldnews: "#ffcc00",
  philosophy: "#cc88ff",
  art: "#ff66aa",
  music: "#88ff44",
  news: "#ffaa44",
  politics: "#ff5555",
};

function getSubColor(sub: string): string {
  return SUBREDDIT_COLORS[sub.toLowerCase()] || "#888888";
}

export default function RedditFieldPage() {
  const postsRef = useRef<Post[]>([]);
  const particlesRef = useRef<FieldParticle[]>([]);
  const mouseRef = useRef<{ x: number; y: number }>({ x: -1, y: -1 });
  const hoverPostRef = useRef<Post | null>(null);
  const scaleRef = useRef(1);
  const offsetRef = useRef({ x: 0, y: 0 });
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const projectPosts = useCallback((rawPosts: Array<Omit<Post, "x" | "y">>) => {
    // Compute TF-IDF vectors from titles
    const titles = rawPosts.map((p) => p.title);
    const vectors = computeTfIdf(titles);
    // t-SNE to 2D
    const positions = tsne2D(vectors, 150, Math.min(8, Math.max(2, rawPosts.length / 10)));
    // Normalize to [-1, 1] range
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of positions) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const rangeX = maxX - minX || 1;
    const rangeY = maxY - minY || 1;
    return rawPosts.map((post, i) => ({
      ...post,
      x: ((positions[i].x - minX) / rangeX) * 2 - 1,
      y: ((positions[i].y - minY) / rangeY) * 2 - 1,
    }));
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch("/api/reddit");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data.posts && data.posts.length > 0) {
          // Sample down for performance
          const sampled = data.posts.slice(0, 100);
          const posts = projectPosts(sampled);
          postsRef.current = posts;
          setIsLive(true);
          setError(null);
          setLastUpdate(Date.now());

          // Initialize particles
          particlesRef.current = Array.from({ length: 1500 }, () => ({
            x: (Math.random() - 0.5) * 2.2,
            y: (Math.random() - 0.5) * 2.2,
            vx: 0,
            vy: 0,
            life: Math.random() * 200,
            maxLife: 200 + Math.random() * 200,
          }));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Fetch failed");
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 300000); // 5 minutes
    return () => clearInterval(interval);
  }, [projectPosts]);

  const computeField = useCallback((px: number, py: number, posts: Post[]): { fx: number; fy: number } => {
    let fx = 0, fy = 0;
    const epsilon = 0.01;
    for (const post of posts) {
      const dx = post.x - px;
      const dy = post.y - py;
      const r2 = dx * dx + dy * dy + epsilon;
      const r = Math.sqrt(r2);
      const strength = Math.log(post.score + 1) / (r2 * 50);
      fx += strength * dx / r;
      fy += strength * dy / r;
    }
    // Clamp
    const mag = Math.sqrt(fx * fx + fy * fy);
    if (mag > 0.05) {
      fx = (fx / mag) * 0.05;
      fy = (fy / mag) * 0.05;
    }
    return { fx, fy };
  }, []);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      const posts = postsRef.current;
      if (posts.length === 0) {
        ctx.fillStyle = "rgba(150,100,220,0.5)";
        ctx.font = "14px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText("Computing semantic field...", w / 2, h / 2);
        ctx.textAlign = "left";
        return;
      }

      // Background gradient
      const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.7);
      bgGrad.addColorStop(0, "#100a20");
      bgGrad.addColorStop(1, "#060410");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Coordinate transform
      const scale = Math.min(w, h) * 0.38;
      const cx = w / 2;
      const cy = h / 2;
      const toScreenX = (x: number) => cx + x * scale;
      const toScreenY = (y: number) => cy + y * scale;
      const toFieldX = (sx: number) => (sx - cx) / scale;
      const toFieldY = (sy: number) => (sy - cy) / scale;

      // Update and draw particles (field visualization)
      const particles = particlesRef.current;
      // Trail effect
      ctx.fillStyle = "rgba(6,4,16,0.12)";
      ctx.fillRect(0, 0, w, h);

      for (const particle of particles) {
        const { fx, fy } = computeField(particle.x, particle.y, posts);
        particle.vx = particle.vx * 0.9 + fx * 0.5;
        particle.vy = particle.vy * 0.9 + fy * 0.5;
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life++;

        // Reset if out of bounds or expired
        if (
          particle.life > particle.maxLife ||
          Math.abs(particle.x) > 1.5 ||
          Math.abs(particle.y) > 1.5
        ) {
          particle.x = (Math.random() - 0.5) * 2.2;
          particle.y = (Math.random() - 0.5) * 2.2;
          particle.vx = 0;
          particle.vy = 0;
          particle.life = 0;
          particle.maxLife = 200 + Math.random() * 200;
        }

        const alpha = Math.min(1, particle.life / 30) * Math.max(0, 1 - particle.life / particle.maxLife);
        const speed = Math.sqrt(particle.vx ** 2 + particle.vy ** 2);
        const brightness = Math.min(1, speed * 30);
        const sx = toScreenX(particle.x);
        const sy = toScreenY(particle.y);
        ctx.fillStyle = `rgba(${100 + brightness * 100},${80 + brightness * 80},${180 + brightness * 75},${alpha * 0.6})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw posts as glowing dots
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      let hovered: Post | null = null;

      for (const post of posts) {
        const px = toScreenX(post.x);
        const py = toScreenY(post.y);
        const r = Math.max(3, Math.log(post.score + 1) * 1.5);
        const color = getSubColor(post.subreddit);

        // Glow
        const grad = ctx.createRadialGradient(px, py, 0, px, py, r * 4);
        grad.addColorStop(0, `${color}44`);
        grad.addColorStop(1, `${color}00`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, r * 4, 0, Math.PI * 2);
        ctx.fill();

        // Dot
        ctx.fillStyle = `${color}cc`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();

        // Bright center
        ctx.fillStyle = `${color}ff`;
        ctx.beginPath();
        ctx.arc(px, py, r * 0.4, 0, Math.PI * 2);
        ctx.fill();

        // Check hover
        if (mx >= 0 && Math.sqrt((mx - px) ** 2 + (my - py) ** 2) < r + 8) {
          hovered = post;
        }
      }
      hoverPostRef.current = hovered;

      // Hover tooltip
      if (hovered) {
        const px = toScreenX(hovered.x);
        const py = toScreenY(hovered.y);
        const title = hovered.title.length > 60
          ? hovered.title.slice(0, 57) + "..."
          : hovered.title;

        const tw = Math.min(350, ctx.measureText(title).width + 20);
        const tx = Math.min(w - tw - 10, px + 15);
        const ty = Math.max(60, py - 50);

        ctx.fillStyle = "rgba(10,8,20,0.92)";
        ctx.strokeStyle = `${getSubColor(hovered.subreddit)}66`;
        ctx.lineWidth = 1;
        ctx.fillRect(tx, ty, tw, 48);
        ctx.strokeRect(tx, ty, tw, 48);

        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.font = "10px 'JetBrains Mono', monospace";
        ctx.textAlign = "left";
        ctx.fillText(title, tx + 8, ty + 14);
        ctx.fillStyle = getSubColor(hovered.subreddit);
        ctx.fillText(`r/${hovered.subreddit}`, tx + 8, ty + 28);
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.fillText(
          `↑${hovered.score}  💬${hovered.num_comments}`,
          tx + 8,
          ty + 42
        );
      }

      // Subreddit legend
      const subs = Array.from(new Set(posts.map((p) => p.subreddit)));
      ctx.font = "9px 'JetBrains Mono', monospace";
      ctx.textAlign = "right";
      for (let i = 0; i < subs.length; i++) {
        const sub = subs[i];
        const color = getSubColor(sub);
        ctx.fillStyle = color;
        ctx.fillText(`r/${sub}`, w - 12, 80 + i * 14);
      }
      ctx.textAlign = "left";

      // Find most controversial post
      let mostControversial = posts[0];
      let maxRatio = 0;
      for (const p of posts) {
        const ratio = p.num_comments / (p.score + 1);
        if (ratio > maxRatio) {
          maxRatio = ratio;
          mostControversial = p;
        }
      }

      // HUD
      ctx.fillStyle = "rgba(150,100,220,0.8)";
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.fillText("REDDIT HIVEMIND TENSOR FIELD", 12, h - 54);
      ctx.fillText(`POSTS: ${posts.length}`, 12, h - 38);
      ctx.fillText(`SUBREDDITS: ${subs.length}`, 12, h - 22);
      ctx.fillText(`PARTICLES: ${particles.length}`, 12, h - 6);

      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.font = "10px 'JetBrains Mono', monospace";
      if (mostControversial) {
        const mcTitle = mostControversial.title.length > 35
          ? mostControversial.title.slice(0, 32) + "..."
          : mostControversial.title;
        ctx.fillText(`CONTROVERSIAL: ${mcTitle}`, w - 12, h - 6);
      }
      ctx.textAlign = "left";
    },
    [computeField]
  );

  const handleMouseMove = useCallback((x: number, y: number) => {
    mouseRef.current = { x, y };
  }, []);

  return (
    <div className="fixed inset-0 pt-12 bg-bg">
      <DataStatus
        source="Reddit API"
        lastUpdate={lastUpdate}
        isLive={isLive}
        error={error}
      />
      <CanvasBase
        onDraw={draw}
        onMouseMove={handleMouseMove}
        backgroundColor="#060410"
      />
    </div>
  );
}
