"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import CanvasBase from "@/components/CanvasBase";
import DataStatus from "@/components/DataStatus";
import VisualizationNav from "@/components/VisualizationNav";

const GRID = 128;
const DX = 1;
const DT = 0.4;
const DAMPING = 0.002;
const WAVE_SPEED = 0.3;

export default function MembranePage() {
  const uRef = useRef<Float32Array | null>(null);
  const uPrevRef = useRef<Float32Array | null>(null);
  const txCountRef = useRef(0);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const idx = (i: number, j: number) => i * GRID + j;

  const initGrid = useCallback(() => {
    uRef.current = new Float32Array(GRID * GRID);
    uPrevRef.current = new Float32Array(GRID * GRID);
  }, []);

  const addImpulse = useCallback(
    (amplitude: number) => {
      const u = uRef.current;
      if (!u) return;
      const cx = Math.floor(Math.random() * (GRID - 20)) + 10;
      const cy = Math.floor(Math.random() * (GRID - 20)) + 10;
      const sigma = 3;
      for (let i = -6; i <= 6; i++) {
        for (let j = -6; j <= 6; j++) {
          const gi = cx + i;
          const gj = cy + j;
          if (gi >= 0 && gi < GRID && gj >= 0 && gj < GRID) {
            u[idx(gi, gj)] +=
              amplitude * Math.exp(-(i * i + j * j) / (2 * sigma * sigma));
          }
        }
      }
    },
    []
  );

  useEffect(() => {
    initGrid();

    // Try to connect to blockchain websocket, fallback to simulation
    let ws: WebSocket | null = null;
    let simInterval: ReturnType<typeof setInterval> | null = null;

    const connectWs = () => {
      try {
        ws = new WebSocket("wss://ws.blockchain.info/inv");
        ws.onopen = () => {
          ws!.send(JSON.stringify({ op: "unconfirmed_sub" }));
          setIsLive(true);
          setError(null);
        };
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.op === "utx") {
              const size = data.x?.size || 250;
              const amplitude = Math.sqrt(size) / 1000;
              addImpulse(amplitude);
              txCountRef.current++;
              setLastUpdate(Date.now());
            }
          } catch {
            // ignore parse errors
          }
        };
        ws.onerror = () => {
          setError("WebSocket error - using simulation");
          startSimulation();
        };
        ws.onclose = () => {
          setIsLive(false);
          startSimulation();
        };
      } catch {
        startSimulation();
      }
    };

    const startSimulation = () => {
      if (simInterval) return;
      setIsLive(true);
      setError(null);
      simInterval = setInterval(() => {
        const amplitude = (Math.random() * 0.3 + 0.1);
        addImpulse(amplitude);
        txCountRef.current++;
        setLastUpdate(Date.now());
      }, 300 + Math.random() * 700);
    };

    connectWs();

    // Fallback: start simulation after 3s if WS hasn't connected
    const fallbackTimer = setTimeout(() => {
      if (!isLive) startSimulation();
    }, 3000);

    return () => {
      if (ws) {
        ws.close();
      }
      if (simInterval) clearInterval(simInterval);
      clearTimeout(fallbackTimer);
    };
  }, [addImpulse, initGrid, isLive]);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const u = uRef.current;
      const uPrev = uPrevRef.current;
      if (!u || !uPrev) return;

      // Solve wave equation with finite differences
      const uNext = new Float32Array(GRID * GRID);
      const c2dt2 = WAVE_SPEED * WAVE_SPEED * DT * DT;
      const dx2 = DX * DX;

      for (let i = 1; i < GRID - 1; i++) {
        for (let j = 1; j < GRID - 1; j++) {
          const laplacian =
            (u[idx(i + 1, j)] +
              u[idx(i - 1, j)] +
              u[idx(i, j + 1)] +
              u[idx(i, j - 1)] -
              4 * u[idx(i, j)]) /
            dx2;
          uNext[idx(i, j)] =
            2 * u[idx(i, j)] -
            uPrev[idx(i, j)] +
            c2dt2 * laplacian -
            DAMPING * DT * (u[idx(i, j)] - uPrev[idx(i, j)]);
        }
      }

      uPrevRef.current = u;
      uRef.current = uNext;

      // Render grid
      const cellW = w / GRID;
      const cellH = h / GRID;
      const imageData = ctx.createImageData(GRID, GRID);
      const data = imageData.data;

      for (let i = 0; i < GRID; i++) {
        for (let j = 0; j < GRID; j++) {
          const v = uNext[idx(i, j)];
          const offset = (j * GRID + i) * 4;

          // Deep blue (negative) -> white (zero) -> bright orange (positive)
          const clamped = Math.max(-1, Math.min(1, v * 3));
          if (clamped < 0) {
            const t = 1 + clamped;
            data[offset] = Math.floor(t * 180);
            data[offset + 1] = Math.floor(t * 180);
            data[offset + 2] = Math.floor(80 + t * 175);
          } else {
            data[offset] = Math.floor(180 + clamped * 75);
            data[offset + 1] = Math.floor(180 - clamped * 100);
            data[offset + 2] = Math.floor(180 - clamped * 160);
          }
          data[offset + 3] = 255;
        }
      }

      // Scale imageData to canvas size
      const offscreen = new OffscreenCanvas(GRID, GRID);
      const offCtx = offscreen.getContext("2d")!;
      offCtx.putImageData(imageData, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(offscreen, 0, 0, w, h);

      // HUD
      ctx.fillStyle = "rgba(255,0,255,0.8)";
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.fillText(`TRANSACTIONS: ${txCountRef.current}`, 12, h - 22);
    },
    []
  );

  return (
    <div className="fixed inset-0 pt-12 bg-bg">
      <DataStatus
        source="blockchain.info"
        lastUpdate={lastUpdate}
        isLive={isLive}
        error={error}
      />
      <CanvasBase onDraw={draw} backgroundColor="#0a0a14" />
      <VisualizationNav />
    </div>
  );
}
