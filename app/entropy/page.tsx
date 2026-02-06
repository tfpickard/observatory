"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import CanvasBase from "@/components/CanvasBase";
import DataStatus from "@/components/DataStatus";
import VisualizationNav from "@/components/VisualizationNav";
import { shannonEntropy } from "@/lib/entropy";
import { randomNormal } from "@/lib/physics";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const PARTICLE_COUNT = 4000;
const DIFFUSION = 0.8;

export default function EntropyPage() {
  const particlesRef = useRef<Particle[]>([]);
  const entropyRef = useRef(0);
  const fpsRef = useRef(0);
  const frameCountRef = useRef(0);
  const lastFpsTimeRef = useRef(0);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initParticles = useCallback(
    (_ctx: CanvasRenderingContext2D, w: number, h: number) => {
      particlesRef.current = Array.from({ length: PARTICLE_COUNT }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: 0,
        vy: 0,
      }));
    },
    []
  );

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Use simulated entropy from protocol distribution ratios
        // In production, this would call Cloudflare Radar API
        const distribution = [
          35 + Math.random() * 10, // HTTP/1.1
          40 + Math.random() * 10, // HTTP/2
          15 + Math.random() * 10, // HTTP/3
          5 + Math.random() * 5,   // Other
          3 + Math.random() * 3,   // QUIC
        ];
        entropyRef.current = shannonEntropy(distribution);
        setIsLive(true);
        setLastUpdate(Date.now());
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Fetch failed");
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, []);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      // FPS calculation
      frameCountRef.current++;
      if (time - lastFpsTimeRef.current >= 1000) {
        fpsRef.current = frameCountRef.current;
        frameCountRef.current = 0;
        lastFpsTimeRef.current = time;
      }

      const entropy = entropyRef.current || 1.5;
      const dt = 0.016;
      const particles = particlesRef.current;

      // Langevin dynamics: dx/dt = v + sqrt(2D) * noise
      for (const p of particles) {
        const noise_x = randomNormal() * Math.sqrt(2 * DIFFUSION) * entropy;
        const noise_y = randomNormal() * Math.sqrt(2 * DIFFUSION) * entropy;
        p.vx = p.vx * 0.95 + noise_x * entropy * 0.5;
        p.vy = p.vy * 0.95 + noise_y * entropy * 0.5;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Wrap around
        if (p.x < 0) p.x += w;
        if (p.x > w) p.x -= w;
        if (p.y < 0) p.y += h;
        if (p.y > h) p.y -= h;
      }

      // Draw particles with motion blur trail
      ctx.fillStyle = "rgba(10,10,10,0.15)";
      ctx.fillRect(0, 0, w, h);

      for (const p of particles) {
        const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        const normalizedSpeed = Math.min(1, speed / 8);

        // Color by speed: blue (slow) -> cyan -> yellow -> red (fast)
        let r: number, g: number, b: number;
        if (normalizedSpeed < 0.33) {
          const t = normalizedSpeed / 0.33;
          r = 0;
          g = Math.floor(t * 200);
          b = Math.floor(150 + t * 105);
        } else if (normalizedSpeed < 0.66) {
          const t = (normalizedSpeed - 0.33) / 0.33;
          r = Math.floor(t * 255);
          g = Math.floor(200 + t * 55);
          b = Math.floor(255 - t * 200);
        } else {
          const t = (normalizedSpeed - 0.66) / 0.34;
          r = 255;
          g = Math.floor(255 - t * 200);
          b = Math.floor(55 - t * 55);
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r},${g},${b},${0.5 + normalizedSpeed * 0.5})`;
        ctx.fill();
      }

      // HUD
      ctx.fillStyle = "rgba(0,255,255,0.8)";
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.fillText(
        `ENTROPY: ${entropy.toFixed(4)} bits`,
        12,
        h - 40
      );
      ctx.fillText(`PARTICLES: ${PARTICLE_COUNT}`, 12, h - 22);

      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.textAlign = "right";
      ctx.fillText(`${fpsRef.current} FPS`, w - 12, h - 22);
      ctx.textAlign = "left";
    },
    []
  );

  return (
    <div className="fixed inset-0 pt-12 bg-bg">
      <DataStatus
        source="Protocol Distribution"
        lastUpdate={lastUpdate}
        isLive={isLive}
        error={error}
      />
      <CanvasBase
        onDraw={draw}
        onInit={initParticles}
        backgroundColor="rgba(10,10,10,1)"
      />
      <VisualizationNav />
    </div>
  );
}
