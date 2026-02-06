"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import CanvasBase from "@/components/CanvasBase";
import DataStatus from "@/components/DataStatus";

interface Exoplanet {
  pl_name: string;
  hostname: string;
  pl_rade: number; // Earth radii
  pl_orbper: number; // orbital period days
  pl_trandep: number; // transit depth %
  pl_trandur: number; // transit duration hours
  st_teff: number; // star temp K
  sy_dist: number; // distance parsecs
  discoverymethod: string;
}

interface Track {
  planet: Exoplanet;
  y: number;
  color: string;
  waveform: OscillatorType;
  category: string;
  phase: number;
  frequency: number;
}

function getPlanetCategory(radius: number): { category: string; color: string; waveform: OscillatorType } {
  if (radius > 10) return { category: "Hot Jupiter", color: "#ff6644", waveform: "sawtooth" };
  if (radius > 4) return { category: "Ice Giant", color: "#44ccdd", waveform: "square" };
  if (radius > 1.5) return { category: "Super-Earth", color: "#44bb88", waveform: "triangle" };
  return { category: "Rocky", color: "#aa9977", waveform: "sine" };
}

function transitShape(phase: number, depth: number, duration: number, period: number): number {
  // phase in [0, 1], returns brightness factor
  const transitFraction = duration / (period * 24);
  const ingressFraction = transitFraction * 0.15;
  const halfTransit = transitFraction / 2;

  // Center transit at phase = 0.5
  const dist = Math.abs(phase - 0.5);
  if (dist > halfTransit) return 1.0;
  if (dist > halfTransit - ingressFraction) {
    const t = (dist - (halfTransit - ingressFraction)) / ingressFraction;
    return 1.0 - depth * 0.01 * (1 - t * t);
  }
  return 1.0 - depth * 0.01;
}

export default function ExoplanetsPage() {
  const tracksRef = useRef<Track[]>([]);
  const simTimeRef = useRef(0);
  const speedRef = useRef(1);
  const playingRef = useRef(true);
  const audioEnabledRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastNoteTimeRef = useRef<Map<string, number>>(new Map());
  const mouseRef = useRef<{ x: number; y: number }>({ x: -1, y: -1 });
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch("/api/exoplanets");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data.planets && data.planets.length > 0) {
          const planets: Exoplanet[] = data.planets
            .filter((p: Exoplanet) => p.pl_rade && p.pl_orbper && p.pl_trandep)
            .slice(0, 15);
          const tracks: Track[] = planets.map((p, i) => {
            const { category, color, waveform } = getPlanetCategory(p.pl_rade);
            return {
              planet: p,
              y: 0, // set during draw
              color,
              waveform,
              category,
              phase: Math.random(),
              frequency: 220 * (p.pl_rade / 1.0), // A3 base * radius ratio
            };
          });
          tracksRef.current = tracks;
          setIsLive(true);
          setError(null);
          setLastUpdate(Date.now());
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Fetch failed");
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        playingRef.current = !playingRef.current;
      } else if (e.key === "+" || e.key === "=") {
        speedRef.current = Math.min(20, speedRef.current * 1.5);
      } else if (e.key === "-") {
        speedRef.current = Math.max(0.1, speedRef.current / 1.5);
      } else if (e.key === "a" || e.key === "A") {
        audioEnabledRef.current = !audioEnabledRef.current;
        if (audioEnabledRef.current && !audioCtxRef.current) {
          audioCtxRef.current = new AudioContext();
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const playTransitNote = useCallback((track: Track) => {
    const ctx = audioCtxRef.current;
    if (!ctx || !audioEnabledRef.current) return;
    const now = Date.now();
    const last = lastNoteTimeRef.current.get(track.planet.pl_name) || 0;
    if (now - last < 500) return; // debounce
    lastNoteTimeRef.current.set(track.planet.pl_name, now);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = track.waveform;
    osc.frequency.value = Math.min(2000, Math.max(80, track.frequency));
    osc.connect(gain);
    gain.connect(ctx.destination);
    const vol = Math.min(0.15, track.planet.pl_trandep * 0.01 * 0.3);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    const dur = Math.min(2, Math.max(0.3, track.planet.pl_trandur * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }, []);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      if (playingRef.current) {
        simTimeRef.current += speedRef.current * 0.016; // days per frame at speed 1
      }
      const simDays = simTimeRef.current;
      const tracks = tracksRef.current;
      if (tracks.length === 0) {
        ctx.fillStyle = "rgba(180,100,255,0.5)";
        ctx.font = "14px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText("Loading exoplanet data...", w / 2, h / 2);
        ctx.textAlign = "left";
        return;
      }

      // Background
      ctx.fillStyle = "#08060f";
      ctx.fillRect(0, 0, w, h);

      // Subtle star background
      const rng = (seed: number) => {
        const x = Math.sin(seed * 127.1) * 43758.5453;
        return x - Math.floor(x);
      };
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      for (let i = 0; i < 150; i++) {
        ctx.beginPath();
        ctx.arc(rng(i) * w, rng(i + 500) * h, rng(i + 1000) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }

      const trackHeight = Math.min(60, (h - 100) / tracks.length);
      const startY = 60;
      const waveW = w - 220;
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      let hoveredTrack = -1;

      // Time window: show last 200 days of simulation
      const timeWindow = 200;
      const timeStart = simDays - timeWindow;

      for (let ti = 0; ti < tracks.length; ti++) {
        const track = tracks[ti];
        const p = track.planet;
        const cy = startY + ti * trackHeight + trackHeight / 2;
        track.y = cy;
        const amplitude = trackHeight * 0.3;

        // Check hover
        if (my > cy - trackHeight / 2 && my < cy + trackHeight / 2 && mx < waveW + 100) {
          hoveredTrack = ti;
        }

        // Draw faint separator line
        ctx.strokeStyle = "rgba(255,255,255,0.03)";
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(100, cy + trackHeight / 2);
        ctx.lineTo(waveW + 100, cy + trackHeight / 2);
        ctx.stroke();

        // Label
        ctx.fillStyle = `${track.color}88`;
        ctx.font = "9px 'JetBrains Mono', monospace";
        ctx.textAlign = "left";
        ctx.fillText(p.pl_name, 12, cy + 3);

        // Draw lightcurve waveform
        ctx.beginPath();
        let transitHappening = false;
        for (let px = 0; px <= waveW; px += 2) {
          const day = timeStart + (px / waveW) * timeWindow;
          const phase = ((day % p.pl_orbper) + p.pl_orbper) % p.pl_orbper / p.pl_orbper;
          const brightness = transitShape(phase, p.pl_trandep, p.pl_trandur, p.pl_orbper);
          const y = cy - (brightness - 1) * amplitude * 100 / p.pl_trandep * 2;
          if (px === 0) ctx.moveTo(100 + px, y);
          else ctx.lineTo(100 + px, y);

          // Check current transit at the right edge
          if (px > waveW - 4 && brightness < 1 - p.pl_trandep * 0.005) {
            transitHappening = true;
          }
        }
        ctx.strokeStyle = `${track.color}${hoveredTrack === ti ? "cc" : "66"}`;
        ctx.lineWidth = hoveredTrack === ti ? 2 : 1.2;
        ctx.stroke();

        // Transit glow when happening
        if (transitHappening) {
          const glowX = waveW + 100;
          const grad = ctx.createRadialGradient(glowX, cy, 0, glowX, cy, 15);
          grad.addColorStop(0, `${track.color}44`);
          grad.addColorStop(1, `${track.color}00`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(glowX, cy, 15, 0, Math.PI * 2);
          ctx.fill();

          // Planet dot
          const planetR = Math.max(2, Math.min(6, Math.log(p.pl_rade + 1) * 3));
          ctx.fillStyle = track.color;
          ctx.beginPath();
          ctx.arc(glowX, cy, planetR, 0, Math.PI * 2);
          ctx.fill();

          // Play sound
          playTransitNote(track);
        }

        // Category indicator on right
        ctx.fillStyle = `${track.color}44`;
        ctx.font = "8px 'JetBrains Mono', monospace";
        ctx.textAlign = "right";
        ctx.fillText(track.category, w - 12, cy + 3);
        ctx.textAlign = "left";
      }

      // Hover tooltip
      if (hoveredTrack >= 0) {
        const track = tracks[hoveredTrack];
        const p = track.planet;
        const tx = Math.min(w - 240, mx + 15);
        const ty = Math.max(60, track.y - 60);
        ctx.fillStyle = "rgba(10,8,20,0.92)";
        ctx.strokeStyle = `${track.color}66`;
        ctx.lineWidth = 1;
        ctx.fillRect(tx, ty, 220, 75);
        ctx.strokeRect(tx, ty, 220, 75);
        ctx.fillStyle = track.color;
        ctx.font = "11px 'JetBrains Mono', monospace";
        ctx.fillText(`${p.pl_name} (${p.hostname})`, tx + 8, ty + 16);
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.font = "10px 'JetBrains Mono', monospace";
        ctx.fillText(`Radius: ${p.pl_rade.toFixed(2)} R⊕  Period: ${p.pl_orbper.toFixed(2)}d`, tx + 8, ty + 32);
        ctx.fillText(`Depth: ${p.pl_trandep.toFixed(4)}%  Duration: ${p.pl_trandur.toFixed(1)}h`, tx + 8, ty + 46);
        ctx.fillText(`Star: ${p.st_teff}K  Dist: ${p.sy_dist.toFixed(1)} pc`, tx + 8, ty + 60);
      }

      // Scrolling time indicator at bottom of waveform area
      ctx.strokeStyle = "rgba(180,100,255,0.3)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(100, startY - 10);
      ctx.lineTo(waveW + 100, startY - 10);
      ctx.stroke();
      ctx.fillStyle = "rgba(180,100,255,0.5)";
      ctx.font = "9px 'JetBrains Mono', monospace";
      for (let i = 0; i <= 4; i++) {
        const day = timeStart + (i / 4) * timeWindow;
        const x = 100 + (i / 4) * waveW;
        ctx.textAlign = "center";
        ctx.fillText(`Day ${day.toFixed(0)}`, x, startY - 14);
      }
      ctx.textAlign = "left";

      // HUD
      ctx.fillStyle = "rgba(180,100,255,0.8)";
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.fillText("EXOPLANET TRANSIT SYMPHONY", 12, h - 54);
      ctx.fillText(`SYSTEMS: ${tracks.length}`, 12, h - 38);
      ctx.fillText(`SIM DAY: ${simDays.toFixed(1)}`, 12, h - 22);

      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.font = "10px 'JetBrains Mono', monospace";
      ctx.fillText(`[SPACE] play/pause  [+/-] speed x${speedRef.current.toFixed(1)}  [A] audio: ${audioEnabledRef.current ? "ON" : "OFF"}`, 12, h - 6);

      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(180,100,255,0.6)";
      ctx.font = "10px 'JetBrains Mono', monospace";
      const categories = ["Hot Jupiter", "Ice Giant", "Super-Earth", "Rocky"];
      const catColors = ["#ff6644", "#44ccdd", "#44bb88", "#aa9977"];
      for (let i = 0; i < categories.length; i++) {
        ctx.fillStyle = catColors[i];
        ctx.fillText(`● ${categories[i]}`, w - 12, h - 54 + i * 14);
      }
      ctx.textAlign = "left";
    },
    [playTransitNote]
  );

  const handleMouseMove = useCallback((x: number, y: number) => {
    mouseRef.current = { x, y };
  }, []);

  return (
    <div className="fixed inset-0 pt-12 bg-bg">
      <DataStatus
        source="NASA Exoplanet Archive"
        lastUpdate={lastUpdate}
        isLive={isLive}
        error={error}
      />
      <CanvasBase
        onDraw={draw}
        onMouseMove={handleMouseMove}
        backgroundColor="#08060f"
      />
    </div>
  );
}
