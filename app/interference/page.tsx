"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import CanvasBase from "@/components/CanvasBase";
import DataStatus from "@/components/DataStatus";
import VisualizationNav from "@/components/VisualizationNav";

interface Aircraft {
  icao24: string;
  lat: number;
  lon: number;
  alt: number;
  velocity: number;
  phase: number;
}

// Bounding box for continental US
const BOUNDS = { minLat: 24, maxLat: 50, minLon: -125, maxLon: -66 };
const RESOLUTION = 256;
const WAVELENGTH = 12;
const K = (2 * Math.PI) / WAVELENGTH;

export default function InterferencePage() {
  const aircraftRef = useRef<Aircraft[]>([]);
  const fieldRef = useRef<Float32Array | null>(null);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aircraftCount, setAircraftCount] = useState(0);

  useEffect(() => {
    fieldRef.current = new Float32Array(RESOLUTION * RESOLUTION);

    const fetchAircraft = async () => {
      try {
        const res = await fetch("/api/opensky");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data.states && data.states.length > 0) {
          aircraftRef.current = data.states
            .filter(
              (s: any[]) =>
                s[6] != null &&
                s[5] != null &&
                Number(s[6]) >= BOUNDS.minLat &&
                Number(s[6]) <= BOUNDS.maxLat &&
                Number(s[5]) >= BOUNDS.minLon &&
                Number(s[5]) <= BOUNDS.maxLon
            )
            .slice(0, 120)
            .map((s: any[]) => ({
              icao24: s[0] as string,
              lat: s[6] as number,
              lon: s[5] as number,
              alt: (s[7] as number) || 10000,
              velocity: (s[9] as number) || 200,
              phase: Math.random() * Math.PI * 2,
            }));
          setAircraftCount(aircraftRef.current.length);
          setIsLive(true);
          setError(null);
        } else {
          throw new Error("No data");
        }
        setLastUpdate(Date.now());
      } catch {
        // Fallback: generate simulated aircraft
        if (aircraftRef.current.length === 0) {
          aircraftRef.current = Array.from({ length: 40 }, (_, i) => ({
            icao24: `SIM${i}`,
            lat: BOUNDS.minLat + Math.random() * (BOUNDS.maxLat - BOUNDS.minLat),
            lon: BOUNDS.minLon + Math.random() * (BOUNDS.maxLon - BOUNDS.minLon),
            alt: 5000 + Math.random() * 35000,
            velocity: 100 + Math.random() * 400,
            phase: Math.random() * Math.PI * 2,
          }));
          setAircraftCount(aircraftRef.current.length);
          setIsLive(true);
          setError("Using simulated data");
          setLastUpdate(Date.now());
        }
      }
    };

    fetchAircraft();
    const interval = setInterval(fetchAircraft, 15000);
    return () => clearInterval(interval);
  }, []);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      const t = time / 1000;
      const aircraft = aircraftRef.current;
      if (aircraft.length === 0) return;

      const field = fieldRef.current!;
      const omega = 2;

      // Compute interference field
      for (let py = 0; py < RESOLUTION; py++) {
        for (let px = 0; px < RESOLUTION; px++) {
          // Map pixel to lat/lon
          const lon =
            BOUNDS.minLon +
            (px / RESOLUTION) * (BOUNDS.maxLon - BOUNDS.minLon);
          const lat =
            BOUNDS.maxLat -
            (py / RESOLUTION) * (BOUNDS.maxLat - BOUNDS.minLat);

          let psi = 0;
          for (const ac of aircraft) {
            const dlat = lat - ac.lat;
            const dlon = lon - ac.lon;
            const dist = Math.sqrt(dlat * dlat + dlon * dlon) * 111; // km approx
            const amplitude = Math.min(1, 5000 / (dist + 50));
            psi += amplitude * Math.sin(K * dist + ac.phase + omega * t);
          }
          field[py * RESOLUTION + px] = psi / Math.sqrt(aircraft.length);
        }
      }

      // Render field
      const imageData = ctx.createImageData(RESOLUTION, RESOLUTION);
      const data = imageData.data;

      for (let i = 0; i < RESOLUTION * RESOLUTION; i++) {
        const v = field[i];
        const intensity = (v + 1) / 2;
        const ci = Math.max(0, Math.min(1, intensity));
        data[i * 4] = Math.floor(ci * 60);
        data[i * 4 + 1] = Math.floor(20 + ci * 180);
        data[i * 4 + 2] = Math.floor(40 + ci * 215);
        data[i * 4 + 3] = 255;
      }

      const offscreen = new OffscreenCanvas(RESOLUTION, RESOLUTION);
      const offCtx = offscreen.getContext("2d")!;
      offCtx.putImageData(imageData, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(offscreen, 0, 0, w, h);

      // Draw aircraft positions
      for (const ac of aircraft) {
        const px =
          ((ac.lon - BOUNDS.minLon) / (BOUNDS.maxLon - BOUNDS.minLon)) * w;
        const py =
          ((BOUNDS.maxLat - ac.lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * h;
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fill();
      }

      // HUD
      ctx.fillStyle = "rgba(0,128,255,0.8)";
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.fillText(`AIRCRAFT: ${aircraft.length}`, 12, h - 22);
      ctx.fillText(`RESOLUTION: ${RESOLUTION}x${RESOLUTION}`, 12, h - 40);
    },
    []
  );

  return (
    <div className="fixed inset-0 pt-12 bg-bg">
      <DataStatus
        source="OpenSky Network"
        lastUpdate={lastUpdate}
        isLive={isLive}
        error={error}
      />
      <CanvasBase onDraw={draw} backgroundColor="#050a15" />
      <VisualizationNav />
    </div>
  );
}
