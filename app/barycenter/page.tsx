"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import CanvasBase from "@/components/CanvasBase";
import DataStatus from "@/components/DataStatus";

interface Planet {
  name: string;
  mass: number; // solar masses
  a: number; // semi-major axis AU
  e: number; // eccentricity
  period: number; // orbital period in years
  phase: number; // initial phase offset
  color: string;
  radius: number; // visual radius
}

const PLANETS: Planet[] = [
  { name: "Mercury", mass: 1.66e-7, a: 0.387, e: 0.206, period: 0.241, phase: 0, color: "#a0a0a0", radius: 2 },
  { name: "Venus", mass: 2.45e-6, a: 0.723, e: 0.007, period: 0.615, phase: 1.2, color: "#e8c56d", radius: 3 },
  { name: "Earth", mass: 3.0e-6, a: 1.0, e: 0.017, period: 1.0, phase: 2.5, color: "#4488ff", radius: 3 },
  { name: "Mars", mass: 3.23e-7, a: 1.524, e: 0.093, period: 1.881, phase: 4.1, color: "#cc4422", radius: 2.5 },
  { name: "Jupiter", mass: 9.54e-4, a: 5.203, e: 0.049, period: 11.862, phase: 0.8, color: "#d4a574", radius: 8 },
  { name: "Saturn", mass: 2.86e-4, a: 9.537, e: 0.057, period: 29.457, phase: 3.4, color: "#e8d5a0", radius: 7 },
  { name: "Uranus", mass: 4.37e-5, a: 19.191, e: 0.046, period: 84.011, phase: 5.7, color: "#88ccdd", radius: 5 },
  { name: "Neptune", mass: 5.15e-5, a: 30.069, e: 0.010, period: 164.8, phase: 1.9, color: "#4466cc", radius: 5 },
];

const SUN_MASS = 1.0;

function getPlanetPos(planet: Planet, timeYears: number): { x: number; y: number } {
  const M = ((2 * Math.PI) / planet.period) * timeYears + planet.phase;
  // Solve Kepler's equation iteratively: E - e*sin(E) = M
  let E = M;
  for (let i = 0; i < 10; i++) {
    E = M + planet.e * Math.sin(E);
  }
  const cosE = Math.cos(E);
  const sinE = Math.sin(E);
  const x = planet.a * (cosE - planet.e);
  const y = planet.a * Math.sqrt(1 - planet.e * planet.e) * sinE;
  return { x, y };
}

export default function BarycenterPage() {
  const simTimeRef = useRef(0);
  const playingRef = useRef(true);
  const speedRef = useRef(0.005); // years per frame
  const sunTrailRef = useRef<Array<{ x: number; y: number }>>([]);
  const baryTrailRef = useRef<Array<{ x: number; y: number }>>([]);
  const hoverRef = useRef<string | null>(null);
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [error] = useState<string | null>(null);

  useEffect(() => {
    setIsLive(true);
    setLastUpdate(Date.now());
  }, []);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      if (playingRef.current) {
        simTimeRef.current += speedRef.current;
      }
      const t = simTimeRef.current;
      const cx = w / 2;
      const cy = h / 2;
      const scale = Math.min(w, h) / 70; // AU to pixels

      // Background
      ctx.fillStyle = "#050510";
      ctx.fillRect(0, 0, w, h);

      // Subtle star field
      const rng = (seed: number) => {
        const x = Math.sin(seed * 127.1) * 43758.5453;
        return x - Math.floor(x);
      };
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      for (let i = 0; i < 200; i++) {
        const sx = rng(i) * w;
        const sy = rng(i + 1000) * h;
        const sr = rng(i + 2000) * 1;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Calculate all planet positions
      const positions = PLANETS.map((p) => ({
        planet: p,
        pos: getPlanetPos(p, t),
      }));

      // Calculate barycenter
      let totalMass = SUN_MASS;
      let bx = 0, by = 0; // Sun at origin initially
      for (const { planet, pos } of positions) {
        totalMass += planet.mass;
        bx += planet.mass * pos.x;
        by += planet.mass * pos.y;
      }
      bx /= totalMass;
      by /= totalMass;

      // Sun offset from barycenter
      const sunX = -bx * (totalMass - SUN_MASS); // approximate
      const sunY = -by * (totalMass - SUN_MASS);

      // Store trails
      sunTrailRef.current.push({ x: sunX, y: sunY });
      if (sunTrailRef.current.length > 2000) sunTrailRef.current.shift();
      baryTrailRef.current.push({ x: bx, y: by });
      if (baryTrailRef.current.length > 2000) baryTrailRef.current.shift();

      // Draw orbital paths (faint ellipses)
      for (const planet of PLANETS) {
        ctx.strokeStyle = `${planet.color}18`;
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 2; a += 0.05) {
          const r = (planet.a * (1 - planet.e * planet.e)) / (1 + planet.e * Math.cos(a));
          const ox = r * Math.cos(a);
          const oy = r * Math.sin(a);
          const px = cx + ox * scale;
          const py = cy + oy * scale;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // Draw sun trail (the wobble path) - zoomed view in corner
      const trailScale = scale * 800; // Zoom in on the wobble
      const trailCx = 140;
      const trailCy = h - 140;

      // Wobble inset background
      ctx.fillStyle = "rgba(20,15,30,0.8)";
      ctx.strokeStyle = "rgba(255,200,50,0.2)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(trailCx, trailCy, 110, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "10px 'JetBrains Mono', monospace";
      ctx.fillStyle = "rgba(255,200,50,0.6)";
      ctx.textAlign = "center";
      ctx.fillText("SUN WOBBLE (ZOOMED)", trailCx, trailCy - 118);
      ctx.textAlign = "left";

      // Draw sun wobble trail in inset
      const trail = sunTrailRef.current;
      if (trail.length > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(trailCx, trailCy, 108, 0, Math.PI * 2);
        ctx.clip();
        for (let i = 1; i < trail.length; i++) {
          const alpha = i / trail.length;
          ctx.strokeStyle = `rgba(255,200,50,${alpha * 0.8})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(
            trailCx + trail[i - 1].x * trailScale,
            trailCy + trail[i - 1].y * trailScale
          );
          ctx.lineTo(
            trailCx + trail[i].x * trailScale,
            trailCy + trail[i].y * trailScale
          );
          ctx.stroke();
        }
        // Current sun position in inset
        const lastSun = trail[trail.length - 1];
        const sxInset = trailCx + lastSun.x * trailScale;
        const syInset = trailCy + lastSun.y * trailScale;
        const sunGrad = ctx.createRadialGradient(sxInset, syInset, 0, sxInset, syInset, 8);
        sunGrad.addColorStop(0, "rgba(255,220,50,1)");
        sunGrad.addColorStop(0.5, "rgba(255,160,20,0.5)");
        sunGrad.addColorStop(1, "rgba(255,100,0,0)");
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(sxInset, syInset, 8, 0, Math.PI * 2);
        ctx.fill();

        // Barycenter crosshair in inset
        ctx.strokeStyle = "rgba(255,255,255,0.8)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(trailCx - 6, trailCy);
        ctx.lineTo(trailCx + 6, trailCy);
        ctx.moveTo(trailCx, trailCy - 6);
        ctx.lineTo(trailCx, trailCy + 6);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(trailCx, trailCy, 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw planets
      let hoverTarget: string | null = null;
      for (const { planet, pos } of positions) {
        const px = cx + pos.x * scale;
        const py = cy + pos.y * scale;

        // Glow
        const grad = ctx.createRadialGradient(px, py, 0, px, py, planet.radius * 3);
        grad.addColorStop(0, `${planet.color}88`);
        grad.addColorStop(1, `${planet.color}00`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, planet.radius * 3, 0, Math.PI * 2);
        ctx.fill();

        // Planet body
        ctx.beginPath();
        ctx.arc(px, py, planet.radius, 0, Math.PI * 2);
        ctx.fillStyle = planet.color;
        ctx.fill();

        // Check hover
        const mx = mouseRef.current.x;
        const my = mouseRef.current.y;
        if (Math.sqrt((mx - px) ** 2 + (my - py) ** 2) < planet.radius + 10) {
          hoverTarget = planet.name;
          // Label
          ctx.fillStyle = "rgba(255,255,255,0.9)";
          ctx.font = "11px 'JetBrains Mono', monospace";
          ctx.fillText(planet.name.toUpperCase(), px + planet.radius + 6, py + 4);
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          ctx.font = "9px 'JetBrains Mono', monospace";
          ctx.fillText(`${planet.a.toFixed(2)} AU`, px + planet.radius + 6, py + 16);
        }
      }
      hoverRef.current = hoverTarget;

      // Draw Sun (large, at center with slight offset for wobble)
      const sunPx = cx + sunX * scale * 0.1; // subtle shift
      const sunPy = cy + sunY * scale * 0.1;
      const sunGrad = ctx.createRadialGradient(sunPx, sunPy, 0, sunPx, sunPy, 18);
      sunGrad.addColorStop(0, "rgba(255,240,200,1)");
      sunGrad.addColorStop(0.3, "rgba(255,200,50,0.9)");
      sunGrad.addColorStop(0.7, "rgba(255,140,20,0.4)");
      sunGrad.addColorStop(1, "rgba(255,100,0,0)");
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunPx, sunPy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sunPx, sunPy, 10, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,230,150,1)";
      ctx.fill();

      // Barycenter crosshair (main view, at center)
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy);
      ctx.lineTo(cx + 8, cy);
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx, cy + 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.stroke();

      // Line from Sun to barycenter (in main view - very subtle)
      ctx.strokeStyle = "rgba(255,200,50,0.15)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sunPx, sunPy);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Distance in solar radii
      const sunBaryDist = Math.sqrt(sunX * sunX + sunY * sunY);
      const solarRadiiAU = 0.00465; // 1 solar radius in AU
      const distSolarRadii = sunBaryDist / solarRadiiAU;

      // Find dominant perturber
      let maxForce = 0;
      let dominant = "Jupiter";
      for (const { planet, pos } of positions) {
        const dist = Math.sqrt(pos.x * pos.x + pos.y * pos.y);
        const force = planet.mass / (dist * dist);
        if (force > maxForce) {
          maxForce = force;
          dominant = planet.name;
        }
      }

      // Date display
      const baseYear = 2024;
      const year = baseYear + t;
      const yearInt = Math.floor(year);
      const dayOfYear = Math.floor((year - yearInt) * 365);
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const monthIdx = Math.min(11, Math.floor(dayOfYear / 30.44));
      const day = Math.floor(dayOfYear - monthIdx * 30.44) + 1;

      // HUD
      ctx.fillStyle = "rgba(255,200,50,0.8)";
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.textAlign = "left";
      ctx.fillText(`DATE: ${months[monthIdx]} ${day}, ${yearInt}`, 12, 80);
      ctx.fillText(`SUN-BARY DIST: ${distSolarRadii.toFixed(2)} R☉`, 12, 96);
      ctx.fillText(`DOMINANT: ${dominant.toUpperCase()}`, 12, 112);
      ctx.fillText(`SPEED: ${(speedRef.current * 365).toFixed(1)} days/frame`, 12, 128);

      // Bottom HUD
      ctx.fillText("SOLAR SYSTEM BARYCENTER", 12, h - 40);
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.fillText("[SPACE] play/pause  [+/-] speed  [R] reset", 12, h - 22);

      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255,200,50,0.6)";
      ctx.fillText(`PLANETS: ${PLANETS.length}`, w - 12, h - 22);
      ctx.textAlign = "left";
    },
    []
  );

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        playingRef.current = !playingRef.current;
      } else if (e.key === "+" || e.key === "=") {
        speedRef.current = Math.min(0.1, speedRef.current * 1.5);
      } else if (e.key === "-") {
        speedRef.current = Math.max(0.0001, speedRef.current / 1.5);
      } else if (e.key === "r" || e.key === "R") {
        simTimeRef.current = 0;
        sunTrailRef.current = [];
        baryTrailRef.current = [];
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const handleMouseMove = useCallback((x: number, y: number) => {
    mouseRef.current = { x, y };
  }, []);

  return (
    <div className="fixed inset-0 pt-12 bg-bg">
      <DataStatus
        source="Keplerian Orbital Elements"
        lastUpdate={lastUpdate}
        isLive={isLive}
        error={error}
      />
      <CanvasBase
        onDraw={draw}
        onMouseMove={handleMouseMove}
        backgroundColor="#050510"
      />
    </div>
  );
}
