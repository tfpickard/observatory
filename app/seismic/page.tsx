"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import CanvasBase from "@/components/CanvasBase";
import DataStatus from "@/components/DataStatus";
import VisualizationNav from "@/components/VisualizationNav";

interface Earthquake {
  lat: number;
  lon: number;
  magnitude: number;
  depth: number;
  place: string;
  time: number;
}

const MAP_W = 360;
const MAP_H = 180;
const GRID = 256;
const WAVE_SPEED = 0.5;
const DT = 0.3;
const DAMPING = 0.003;

export default function SeismicPage() {
  const quakesRef = useRef<Earthquake[]>([]);
  const uRef = useRef<Float32Array | null>(null);
  const uPrevRef = useRef<Float32Array | null>(null);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quakeList, setQuakeList] = useState<Earthquake[]>([]);

  const idx = (i: number, j: number) => i * GRID + j;

  useEffect(() => {
    uRef.current = new Float32Array(GRID * GRID);
    uPrevRef.current = new Float32Array(GRID * GRID);

    const fetchQuakes = async () => {
      try {
        const res = await fetch("/api/earthquakes");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        if (data.features && data.features.length > 0) {
          const quakes: Earthquake[] = data.features.map(
            (f: { properties: { mag: number; place: string; time: number }; geometry: { coordinates: number[] } }) => ({
              lat: f.geometry.coordinates[1],
              lon: f.geometry.coordinates[0],
              magnitude: f.properties.mag,
              depth: f.geometry.coordinates[2],
              place: f.properties.place || "Unknown",
              time: f.properties.time,
            })
          );
          quakesRef.current = quakes;
          setQuakeList(quakes.slice(0, 8));
          setIsLive(true);
          setError(null);

          // Add impulses for new quakes
          const u = uRef.current!;
          for (const q of quakes) {
            const gx = Math.floor(((q.lon + 180) / 360) * GRID);
            const gy = Math.floor(((90 - q.lat) / 180) * GRID);
            const amplitude = Math.pow(q.magnitude, 1.5) / 20;
            const sigma = 3 + q.magnitude;
            for (let di = -10; di <= 10; di++) {
              for (let dj = -10; dj <= 10; dj++) {
                const gi = gy + di;
                const gj = (gx + dj + GRID) % GRID;
                if (gi >= 0 && gi < GRID) {
                  u[idx(gi, gj)] +=
                    amplitude *
                    Math.exp(-(di * di + dj * dj) / (2 * sigma * sigma));
                }
              }
            }
          }
        } else {
          throw new Error("No earthquake data");
        }
        setLastUpdate(Date.now());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Fetch failed");
        // Add simulated quakes
        if (quakesRef.current.length === 0) {
          const simQuakes: Earthquake[] = [
            { lat: 35.6, lon: 139.7, magnitude: 4.5, depth: 30, place: "Near Tokyo, Japan", time: Date.now() },
            { lat: 37.7, lon: -122.4, magnitude: 3.2, depth: 10, place: "San Francisco, CA", time: Date.now() },
            { lat: -33.4, lon: -70.6, magnitude: 5.1, depth: 50, place: "Santiago, Chile", time: Date.now() },
            { lat: 41.0, lon: 29.0, magnitude: 3.8, depth: 20, place: "Istanbul, Turkey", time: Date.now() },
          ];
          quakesRef.current = simQuakes;
          setQuakeList(simQuakes);
          setIsLive(true);
          setLastUpdate(Date.now());

          const u = uRef.current!;
          for (const q of simQuakes) {
            const gx = Math.floor(((q.lon + 180) / 360) * GRID);
            const gy = Math.floor(((90 - q.lat) / 180) * GRID);
            const amplitude = Math.pow(q.magnitude, 1.5) / 20;
            const sigma = 3 + q.magnitude;
            for (let di = -10; di <= 10; di++) {
              for (let dj = -10; dj <= 10; dj++) {
                const gi = gy + di;
                const gj = (gx + dj + GRID) % GRID;
                if (gi >= 0 && gi < GRID) {
                  u[idx(gi, gj)] += amplitude * Math.exp(-(di * di + dj * dj) / (2 * sigma * sigma));
                }
              }
            }
          }
        }
      }
    };

    fetchQuakes();
    const interval = setInterval(fetchQuakes, 60000);
    return () => clearInterval(interval);
  }, []);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      const u = uRef.current;
      const uPrev = uPrevRef.current;
      if (!u || !uPrev) return;

      // Wave equation update
      const uNext = new Float32Array(GRID * GRID);
      const c2dt2 = WAVE_SPEED * WAVE_SPEED * DT * DT;

      for (let i = 1; i < GRID - 1; i++) {
        for (let j = 0; j < GRID; j++) {
          const jl = (j - 1 + GRID) % GRID;
          const jr = (j + 1) % GRID;
          const laplacian =
            u[idx(i + 1, j)] + u[idx(i - 1, j)] +
            u[idx(i, jr)] + u[idx(i, jl)] -
            4 * u[idx(i, j)];
          uNext[idx(i, j)] =
            2 * u[idx(i, j)] - uPrev[idx(i, j)] +
            c2dt2 * laplacian -
            DAMPING * DT * (u[idx(i, j)] - uPrev[idx(i, j)]);
        }
      }

      uPrevRef.current = u;
      uRef.current = uNext;

      // Render to image
      const imageData = ctx.createImageData(GRID, GRID);
      const data = imageData.data;

      for (let i = 0; i < GRID; i++) {
        for (let j = 0; j < GRID; j++) {
          const v = uNext[idx(i, j)];
          const offset = (i * GRID + j) * 4;

          // Base: dark blue/gray earth
          const baseR = 15;
          const baseG = 20;
          const baseB = 35;

          const clamped = Math.max(-1, Math.min(1, v * 5));
          if (clamped > 0.01) {
            // Positive: bright orange/red
            data[offset] = Math.floor(baseR + clamped * 240);
            data[offset + 1] = Math.floor(baseG + clamped * 80);
            data[offset + 2] = Math.floor(baseB - clamped * 20);
          } else if (clamped < -0.01) {
            // Negative: deep blue
            const t = -clamped;
            data[offset] = Math.floor(baseR - t * 10);
            data[offset + 1] = Math.floor(baseG + t * 20);
            data[offset + 2] = Math.floor(baseB + t * 80);
          } else {
            data[offset] = baseR;
            data[offset + 1] = baseG;
            data[offset + 2] = baseB;
          }
          data[offset + 3] = 255;
        }
      }

      const offscreen = new OffscreenCanvas(GRID, GRID);
      const offCtx = offscreen.getContext("2d")!;
      offCtx.putImageData(imageData, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(offscreen, 0, 0, w, h);

      // Draw grid lines (faint)
      ctx.strokeStyle = "rgba(255,255,255,0.03)";
      ctx.lineWidth = 0.5;
      for (let lon = -180; lon <= 180; lon += 30) {
        const x = ((lon + 180) / 360) * w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let lat = -90; lat <= 90; lat += 30) {
        const y = ((90 - lat) / 180) * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Draw earthquake epicenters
      const quakes = quakesRef.current;
      const t = time / 1000;
      for (const q of quakes) {
        const px = ((q.lon + 180) / 360) * w;
        const py = ((90 - q.lat) / 180) * h;

        // Pulsing ring
        for (let ring = 0; ring < 3; ring++) {
          const radius = ((t * 10 + ring * 8) % 30) + q.magnitude;
          const alpha = Math.max(0, 1 - radius / 30) * 0.5;
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,80,50,${alpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Center dot
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2, q.magnitude), 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,80,50,0.8)";
        ctx.fill();
      }

      // Earthquake list HUD
      ctx.fillStyle = "rgba(255,50,50,0.8)";
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.fillText(`EARTHQUAKES: ${quakes.length}`, 12, h - 22);

      // Right side: recent quakes
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.font = "10px 'JetBrains Mono', monospace";
      const recent = quakes.slice(0, 5);
      for (let i = 0; i < recent.length; i++) {
        const q = recent[i];
        ctx.fillText(
          `M${q.magnitude.toFixed(1)} ${q.place.slice(0, 30)}`,
          w - 12,
          h - 22 - i * 14
        );
      }
      ctx.textAlign = "left";
    },
    []
  );

  return (
    <div className="fixed inset-0 pt-12 bg-bg">
      <DataStatus
        source="USGS Earthquake API"
        lastUpdate={lastUpdate}
        isLive={isLive}
        error={error}
      />
      <CanvasBase onDraw={draw} backgroundColor="#0a1020" />
      <VisualizationNav />
    </div>
  );
}
