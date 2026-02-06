"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import CanvasBase from "@/components/CanvasBase";
import DataStatus from "@/components/DataStatus";
import { randomNormal } from "@/lib/physics";

interface Strike {
  lat: number;
  lon: number;
  timestamp: number;
  polarity: number; // +1 or -1
  peakCurrent: number; // kA
}

interface BoltSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
}

interface ActiveBolt {
  segments: BoltSegment[];
  x: number;
  y: number;
  birth: number;
  duration: number;
  polarity: number;
  peakCurrent: number;
  flashIntensity: number;
}

const CONTINENTS: number[][][] = [
  [[-130,50],[-125,60],[-110,65],[-95,70],[-80,65],[-60,50],[-65,45],[-75,30],[-80,25],[-85,30],[-95,25],[-105,20],[-115,30],[-125,40],[-130,50]],
  [[-80,10],[-75,5],[-70,-5],[-60,-5],[-50,0],[-35,-5],[-35,-15],[-40,-22],[-50,-25],[-55,-30],[-60,-40],[-65,-55],[-70,-45],[-75,-15],[-80,10]],
  [[-10,35],[0,40],[5,45],[10,55],[25,60],[30,70],[40,65],[30,55],[28,45],[25,35],[10,38],[0,38],[-10,35]],
  [[-15,15],[-5,5],[5,5],[10,0],[20,-5],[30,-10],[35,-25],[30,-35],[20,-35],[15,-25],[10,-5],[0,5],[-5,5],[-15,5],[-15,15]],
  [[25,35],[35,35],[45,25],[60,25],[70,20],[80,15],[90,20],[100,15],[105,10],[110,20],[120,25],[130,35],[140,40],[145,50],[150,60],[170,65],[180,65],[180,70],[140,70],[120,70],[90,75],[70,72],[55,65],[40,65],[28,45],[25,35]],
  [[115,-15],[130,-12],[140,-15],[150,-22],[150,-30],[145,-38],[135,-35],[130,-30],[115,-25],[115,-15]],
];

// Storm hotspots for realistic synthetic strike generation
const STORM_ZONES = [
  { lat: 5, lon: -75, intensity: 1.0, name: "Lake Maracaibo" },
  { lat: -2, lon: 28, intensity: 0.9, name: "Congo Basin" },
  { lat: 30, lon: -90, intensity: 0.7, name: "Gulf Coast" },
  { lat: 25, lon: 80, intensity: 0.8, name: "Indian Monsoon" },
  { lat: -15, lon: 130, intensity: 0.6, name: "Northern Australia" },
  { lat: 10, lon: 105, intensity: 0.7, name: "Southeast Asia" },
  { lat: 35, lon: -5, intensity: 0.4, name: "Mediterranean" },
  { lat: -25, lon: -55, intensity: 0.6, name: "Pampas" },
  { lat: 45, lon: -80, intensity: 0.5, name: "Great Lakes" },
  { lat: 5, lon: 10, intensity: 0.7, name: "Gulf of Guinea" },
];

function generateBolt(
  x1: number, y1: number, x2: number, y2: number,
  depth: number, width: number
): BoltSegment[] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (depth === 0 || len < 3) {
    return [{ x1, y1, x2, y2, width }];
  }
  const displacement = len * 0.25;
  const mx = (x1 + x2) / 2 + randomNormal() * displacement;
  const my = (y1 + y2) / 2 + randomNormal() * displacement;
  const segments = [
    ...generateBolt(x1, y1, mx, my, depth - 1, width),
    ...generateBolt(mx, my, x2, y2, depth - 1, width),
  ];
  if (Math.random() < 0.35 && depth > 1) {
    const branchLen = len * 0.4;
    const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.5;
    const bx = mx + Math.cos(angle) * branchLen;
    const by = my + Math.sin(angle) * branchLen;
    segments.push(
      ...generateBolt(mx, my, bx, by, Math.max(0, depth - 2), width * 0.5)
    );
  }
  return segments;
}

function generateSyntheticStrike(): Strike {
  // Pick a random storm zone weighted by intensity
  const totalIntensity = STORM_ZONES.reduce((s, z) => s + z.intensity, 0);
  let r = Math.random() * totalIntensity;
  let zone = STORM_ZONES[0];
  for (const z of STORM_ZONES) {
    r -= z.intensity;
    if (r <= 0) { zone = z; break; }
  }
  return {
    lat: zone.lat + randomNormal() * 8,
    lon: zone.lon + randomNormal() * 10,
    timestamp: Date.now(),
    polarity: Math.random() < 0.1 ? 1 : -1,
    peakCurrent: 10 + Math.random() * 200,
  };
}

export default function LightningPage() {
  const boltsRef = useRef<ActiveBolt[]>([]);
  const strikesRef = useRef<Strike[]>([]);
  const lastStrikeTimeRef = useRef(0);
  const strikeCountRef = useRef({ minute: 0, hour: 0, minuteTime: 0 });
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [error] = useState<string | null>(null);

  useEffect(() => {
    setIsLive(true);
    setLastUpdate(Date.now());
    // Generate initial batch of strikes
    for (let i = 0; i < 50; i++) {
      strikesRef.current.push(generateSyntheticStrike());
    }
    strikeCountRef.current.minuteTime = Date.now();

    const interval = setInterval(() => {
      // Generate new strikes at realistic rate (~40-50/sec globally mapped to a few per interval)
      const count = 1 + Math.floor(Math.random() * 4);
      for (let i = 0; i < count; i++) {
        strikesRef.current.push(generateSyntheticStrike());
      }
      // Trim old strikes
      const cutoff = Date.now() - 600000;
      strikesRef.current = strikesRef.current.filter((s) => s.timestamp > cutoff);
      setLastUpdate(Date.now());

      // Update strike counters
      const now = Date.now();
      const minuteStrikes = strikesRef.current.filter((s) => now - s.timestamp < 60000);
      strikeCountRef.current.minute = minuteStrikes.length;
      strikeCountRef.current.hour = strikesRef.current.length * 6; // extrapolate
    }, 200);
    return () => clearInterval(interval);
  }, []);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      const now = Date.now();

      // Stormy background
      ctx.fillStyle = "#0c0e14";
      ctx.fillRect(0, 0, w, h);

      // Draw continents
      ctx.fillStyle = "rgba(25,30,40,0.8)";
      ctx.strokeStyle = "rgba(60,70,90,0.3)";
      ctx.lineWidth = 0.5;
      for (const continent of CONTINENTS) {
        ctx.beginPath();
        for (let i = 0; i < continent.length; i++) {
          const x = ((continent[i][0] + 180) / 360) * w;
          const y = ((90 - continent[i][1]) / 180) * h;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Grid lines
      ctx.strokeStyle = "rgba(255,255,255,0.02)";
      ctx.lineWidth = 0.5;
      for (let lon = -180; lon <= 180; lon += 30) {
        const x = ((lon + 180) / 360) * w;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let lat = -90; lat <= 90; lat += 30) {
        const y = ((90 - lat) / 180) * h;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      // Draw storm zone indicators (subtle)
      for (const zone of STORM_ZONES) {
        const zx = ((zone.lon + 180) / 360) * w;
        const zy = ((90 - zone.lat) / 180) * h;
        const grad = ctx.createRadialGradient(zx, zy, 0, zx, zy, 40 * zone.intensity);
        grad.addColorStop(0, `rgba(100,80,150,${0.08 * zone.intensity})`);
        grad.addColorStop(1, "rgba(100,80,150,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(zx, zy, 40 * zone.intensity, 0, Math.PI * 2);
        ctx.fill();
      }

      // Spawn new bolts from recent strikes
      const recentStrikes = strikesRef.current.filter(
        (s) => s.timestamp > lastStrikeTimeRef.current
      );
      for (const strike of recentStrikes) {
        const sx = ((strike.lon + 180) / 360) * w;
        const sy = ((90 - strike.lat) / 180) * h;
        const boltHeight = 30 + Math.random() * 50;
        const segments = generateBolt(
          sx, sy - boltHeight, sx, sy,
          5 + Math.floor(Math.random() * 2),
          strike.polarity > 0 ? 2.5 : 1.5
        );
        boltsRef.current.push({
          segments,
          x: sx,
          y: sy,
          birth: time,
          duration: 1500 + Math.random() * 1500,
          polarity: strike.polarity,
          peakCurrent: strike.peakCurrent,
          flashIntensity: Math.min(1, strike.peakCurrent / 150),
        });
      }
      if (recentStrikes.length > 0) {
        lastStrikeTimeRef.current = now;
      }

      // Draw and update bolts
      const activeBolts: ActiveBolt[] = [];
      for (const bolt of boltsRef.current) {
        const age = time - bolt.birth;
        if (age > bolt.duration) continue;
        activeBolts.push(bolt);

        const progress = age / bolt.duration;
        const alpha = progress < 0.05
          ? progress / 0.05
          : Math.max(0, 1 - (progress - 0.05) / 0.95);

        // Flash effect at strike point
        if (progress < 0.1) {
          const flashAlpha = (1 - progress / 0.1) * bolt.flashIntensity * 0.3;
          const flashGrad = ctx.createRadialGradient(
            bolt.x, bolt.y, 0, bolt.x, bolt.y, 60
          );
          flashGrad.addColorStop(0, `rgba(255,255,255,${flashAlpha})`);
          flashGrad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = flashGrad;
          ctx.beginPath();
          ctx.arc(bolt.x, bolt.y, 60, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw bolt segments
        for (const seg of bolt.segments) {
          // Glow layer
          ctx.strokeStyle = bolt.polarity > 0
            ? `rgba(255,150,80,${alpha * 0.3})`
            : `rgba(100,150,255,${alpha * 0.3})`;
          ctx.lineWidth = seg.width * 4;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();

          // Core line
          ctx.strokeStyle = bolt.polarity > 0
            ? `rgba(255,200,150,${alpha * 0.9})`
            : `rgba(200,220,255,${alpha * 0.9})`;
          ctx.lineWidth = seg.width;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();

          // Bright core
          ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.7})`;
          ctx.lineWidth = seg.width * 0.3;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();
        }
      }
      boltsRef.current = activeBolts;

      // Draw fading strike markers for recent strikes
      for (const strike of strikesRef.current) {
        const age = (now - strike.timestamp) / 1000;
        if (age > 30) continue;
        const sx = ((strike.lon + 180) / 360) * w;
        const sy = ((90 - strike.lat) / 180) * h;
        const alpha = Math.max(0, 1 - age / 30) * 0.4;
        ctx.fillStyle = strike.polarity > 0
          ? `rgba(255,150,80,${alpha})`
          : `rgba(100,180,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // HUD
      const stats = strikeCountRef.current;
      const positiveCount = strikesRef.current.filter((s) => s.polarity > 0).length;
      const negativeCount = strikesRef.current.length - positiveCount;

      ctx.fillStyle = "rgba(100,150,255,0.8)";
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.textAlign = "left";
      ctx.fillText("GLOBAL LIGHTNING NETWORK", 12, h - 70);
      ctx.fillText(`STRIKES/MIN: ${stats.minute}`, 12, h - 54);
      ctx.fillText(`STRIKES/HR: ~${stats.hour}`, 12, h - 38);
      ctx.fillText(`ACTIVE BOLTS: ${activeBolts.length}`, 12, h - 22);

      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(100,180,255,0.7)";
      ctx.fillText(`CG-: ${negativeCount}`, w - 12, h - 38);
      ctx.fillStyle = "rgba(255,150,80,0.7)";
      ctx.fillText(`CG+: ${positiveCount}`, w - 12, h - 22);

      // Most active region
      let maxZone = STORM_ZONES[0];
      for (const z of STORM_ZONES) {
        if (z.intensity > maxZone.intensity) maxZone = z;
      }
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.font = "10px 'JetBrains Mono', monospace";
      ctx.fillText(`HOTSPOT: ${maxZone.name}`, w - 12, h - 54);
      ctx.textAlign = "left";
    },
    []
  );

  return (
    <div className="fixed inset-0 pt-12 bg-bg">
      <DataStatus
        source="Synthetic Lightning Model"
        lastUpdate={lastUpdate}
        isLive={isLive}
        error={error}
      />
      <CanvasBase onDraw={draw} backgroundColor="#0c0e14" />
    </div>
  );
}
