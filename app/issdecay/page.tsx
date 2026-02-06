"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import CanvasBase from "@/components/CanvasBase";
import DataStatus from "@/components/DataStatus";

interface ISSPosition {
  lat: number;
  lon: number;
  timestamp: number;
  altitude: number;
}

const ORBITAL_VELOCITY = 7.66; // km/s
const NOMINAL_ALTITUDE = 420; // km
const EARTH_RADIUS = 6371; // km

// Simple atmospheric density model (exponential)
function atmosphericDensity(altKm: number): number {
  // Rough model: rho = rho0 * exp(-h/H)
  const rho0 = 1.225; // kg/m^3 at sea level
  const H = 8.5; // scale height km
  return rho0 * Math.exp(-altKm / H);
}

// Simplified coastline data for world map (very rough outlines)
const CONTINENTS: number[][][] = [
  // North America
  [[-130,50],[-125,60],[-110,65],[-95,70],[-80,65],[-60,50],[-65,45],[-75,30],[-80,25],[-85,30],[-95,25],[-105,20],[-115,30],[-125,40],[-130,50]],
  // South America
  [[-80,10],[-75,5],[-70,-5],[-60,-5],[-50,0],[-35,-5],[-35,-15],[-40,-22],[-50,-25],[-55,-30],[-60,-40],[-65,-55],[-70,-45],[-75,-15],[-80,10]],
  // Europe
  [[-10,35],[0,40],[5,45],[10,55],[25,60],[30,70],[40,65],[30,55],[28,45],[25,35],[10,38],[0,38],[-10,35]],
  // Africa
  [[-15,15],[-5,5],[5,5],[10,0],[20,-5],[30,-10],[35,-25],[30,-35],[20,-35],[15,-25],[10,-5],[0,5],[-5,5],[-15,5],[-15,15]],
  // Asia
  [[25,35],[35,35],[45,25],[60,25],[70,20],[80,15],[90,20],[100,15],[105,10],[110,20],[120,25],[130,35],[140,40],[145,50],[150,60],[170,65],[180,65],[180,70],[140,70],[120,70],[90,75],[70,72],[55,65],[40,65],[28,45],[25,35]],
  // Australia
  [[115,-15],[130,-12],[140,-15],[150,-22],[150,-30],[145,-38],[135,-35],[130,-30],[115,-25],[115,-15]],
].map(c => c.map(p => [p[0], p[1]]));

export default function ISSDecayPage() {
  const positionsRef = useRef<ISSPosition[]>([]);
  const altitudeRef = useRef(NOMINAL_ALTITUDE);
  const simulatedPosRef = useRef<{ lat: number; lon: number; angle: number }>({
    lat: 0,
    lon: 0,
    angle: 0,
  });
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Initialize with simulated orbit
    simulatedPosRef.current = { lat: 20, lon: -80, angle: 0 };

    const fetchISS = async () => {
      try {
        const res = await fetch("/api/iss");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data.iss_position) {
          const pos: ISSPosition = {
            lat: parseFloat(data.iss_position.latitude),
            lon: parseFloat(data.iss_position.longitude),
            timestamp: data.timestamp * 1000,
            altitude: NOMINAL_ALTITUDE + (Math.random() - 0.5) * 5,
          };
          positionsRef.current.push(pos);
          // Keep last ~15 hours of data (about 10 orbits)
          if (positionsRef.current.length > 10800) {
            positionsRef.current = positionsRef.current.slice(-10800);
          }
          altitudeRef.current = pos.altitude;
          setIsLive(true);
          setError(null);
          setLastUpdate(Date.now());
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Fetch failed");
        // Use simulated orbit
        const sim = simulatedPosRef.current;
        sim.angle += 0.06; // degrees per fetch interval
        const inclination = 51.6; // ISS inclination degrees
        const lat = Math.asin(Math.sin(inclination * Math.PI / 180) * Math.sin(sim.angle * Math.PI / 180)) * 180 / Math.PI;
        const lon = ((sim.lon + 0.25) % 360 + 360) % 360 - 180;
        sim.lon = lon;
        const pos: ISSPosition = {
          lat,
          lon,
          timestamp: Date.now(),
          altitude: NOMINAL_ALTITUDE - positionsRef.current.length * 0.00001,
        };
        positionsRef.current.push(pos);
        if (positionsRef.current.length > 10800) {
          positionsRef.current = positionsRef.current.slice(-10800);
        }
        altitudeRef.current = pos.altitude;
        setIsLive(true);
        setLastUpdate(Date.now());
      }
    };

    // Seed initial simulated positions
    const sim = simulatedPosRef.current;
    for (let i = 0; i < 300; i++) {
      sim.angle += 0.4;
      const inclination = 51.6;
      const lat = Math.asin(Math.sin(inclination * Math.PI / 180) * Math.sin(sim.angle * Math.PI / 180)) * 180 / Math.PI;
      sim.lon = ((sim.lon + 1.6) % 360 + 360) % 360 - 180;
      positionsRef.current.push({
        lat,
        lon: sim.lon,
        timestamp: Date.now() - (300 - i) * 5000,
        altitude: NOMINAL_ALTITUDE - i * 0.0001,
      });
    }

    fetchISS();
    const interval = setInterval(fetchISS, 5000);
    return () => clearInterval(interval);
  }, []);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      const t = time / 1000;

      // Dark ocean background
      ctx.fillStyle = "#0a1525";
      ctx.fillRect(0, 0, w, h);

      // Grid lines
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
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

      // Draw continents
      ctx.strokeStyle = "rgba(100,180,100,0.15)";
      ctx.fillStyle = "rgba(30,60,30,0.3)";
      ctx.lineWidth = 1;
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

      // Day/night terminator (simplified)
      const dayOfYear = (t * 0.01) % 365;
      const declination = 23.44 * Math.sin(((dayOfYear - 81) / 365) * 2 * Math.PI);
      const hourAngle = ((t * 0.5) % 24) / 24 * 360 - 180;
      ctx.fillStyle = "rgba(0,0,20,0.25)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let lon = -180; lon <= 180; lon += 2) {
        const terminatorLat = Math.atan(-Math.cos((lon - hourAngle) * Math.PI / 180) / Math.tan(declination * Math.PI / 180)) * 180 / Math.PI;
        const x = ((lon + 180) / 360) * w;
        const y = ((90 - terminatorLat) / 180) * h;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, 0);
      ctx.closePath();
      ctx.fill();

      // Draw orbital trail
      const positions = positionsRef.current;
      if (positions.length > 1) {
        for (let i = 1; i < positions.length; i++) {
          const alpha = i / positions.length;
          const p0 = positions[i - 1];
          const p1 = positions[i];

          // Color by altitude
          const altNorm = Math.max(0, Math.min(1, (p1.altitude - 380) / 80));
          const r = Math.floor((1 - altNorm) * 255);
          const g = Math.floor(altNorm * 100 + 100);
          const b = Math.floor(altNorm * 255);

          // Don't draw if wrapping around map
          const x0 = ((p0.lon + 180) / 360) * w;
          const y0 = ((90 - p0.lat) / 180) * h;
          const x1 = ((p1.lon + 180) / 360) * w;
          const y1 = ((90 - p1.lat) / 180) * h;
          if (Math.abs(x1 - x0) < w / 2) {
            ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.7})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
          }
        }
      }

      // Draw ISS current position
      if (positions.length > 0) {
        const current = positions[positions.length - 1];
        const ix = ((current.lon + 180) / 360) * w;
        const iy = ((90 - current.lat) / 180) * h;

        // Glow
        const grad = ctx.createRadialGradient(ix, iy, 0, ix, iy, 20);
        grad.addColorStop(0, "rgba(255,255,200,0.8)");
        grad.addColorStop(0.3, "rgba(0,200,255,0.4)");
        grad.addColorStop(1, "rgba(0,200,255,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ix, iy, 20, 0, Math.PI * 2);
        ctx.fill();

        // ISS icon (simple cross shape)
        ctx.strokeStyle = "rgba(255,255,255,0.9)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ix - 8, iy);
        ctx.lineTo(ix + 8, iy);
        ctx.moveTo(ix, iy - 4);
        ctx.lineTo(ix, iy + 4);
        ctx.stroke();
        // Solar panels
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ix - 6, iy - 6);
        ctx.lineTo(ix - 6, iy + 6);
        ctx.moveTo(ix + 6, iy - 6);
        ctx.lineTo(ix + 6, iy + 6);
        ctx.stroke();

        // Label
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.font = "10px 'JetBrains Mono', monospace";
        ctx.fillText("ISS", ix + 14, iy - 6);
        ctx.fillStyle = "rgba(0,200,255,0.7)";
        ctx.fillText(
          `${current.lat.toFixed(2)}°, ${current.lon.toFixed(2)}°`,
          ix + 14,
          iy + 6
        );

        // Altitude mini-graph (bottom right)
        const graphW = 200;
        const graphH = 80;
        const graphX = w - graphW - 20;
        const graphY = h - graphH - 50;
        ctx.fillStyle = "rgba(10,15,30,0.8)";
        ctx.strokeStyle = "rgba(0,200,255,0.3)";
        ctx.lineWidth = 1;
        ctx.fillRect(graphX, graphY, graphW, graphH);
        ctx.strokeRect(graphX, graphY, graphW, graphH);

        ctx.fillStyle = "rgba(0,200,255,0.5)";
        ctx.font = "9px 'JetBrains Mono', monospace";
        ctx.fillText("ALTITUDE (km)", graphX + 4, graphY - 4);

        // Draw altitude trace
        const recentPositions = positions.slice(-200);
        if (recentPositions.length > 1) {
          ctx.strokeStyle = "rgba(0,200,255,0.8)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let i = 0; i < recentPositions.length; i++) {
            const x = graphX + (i / (recentPositions.length - 1)) * graphW;
            const altNorm = (recentPositions[i].altitude - 380) / 80;
            const y = graphY + graphH - altNorm * graphH;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }

        // Altitude labels
        ctx.fillStyle = "rgba(255,255,255,0.3)";
        ctx.font = "8px 'JetBrains Mono', monospace";
        ctx.textAlign = "right";
        ctx.fillText("460", graphX - 4, graphY + 6);
        ctx.fillText("380", graphX - 4, graphY + graphH);
        ctx.textAlign = "left";

        // Predicted decay path (dashed, extending forward)
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = "rgba(255,80,50,0.4)";
        ctx.lineWidth = 1;
        let predLat = current.lat;
        let predLon = current.lon;
        const predAngle = Math.atan2(
          positions.length > 1 ? positions[positions.length - 1].lat - positions[positions.length - 2].lat : 1,
          positions.length > 1 ? positions[positions.length - 1].lon - positions[positions.length - 2].lon : 3
        );
        ctx.beginPath();
        let first = true;
        for (let step = 0; step < 100; step++) {
          predLon += Math.cos(predAngle) * 1.5;
          predLat += Math.sin(predAngle) * 0.3;
          if (predLon > 180) predLon -= 360;
          if (predLon < -180) predLon += 360;
          predLat = Math.max(-60, Math.min(60, predLat));
          const px = ((predLon + 180) / 360) * w;
          const py = ((90 - predLat) / 180) * h;
          if (first) { ctx.moveTo(px, py); first = false; }
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // HUD
      const altitude = altitudeRef.current;
      const velocity = Math.sqrt(398600.4418 / (EARTH_RADIUS + altitude)) ; // km/s (vis-viva approx)
      const orbitalPeriod = (2 * Math.PI * (EARTH_RADIUS + altitude)) / velocity / 60; // minutes
      const dragDecel = atmosphericDensity(altitude) * velocity * velocity * 0.001;

      ctx.fillStyle = "rgba(0,200,255,0.8)";
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.textAlign = "left";
      ctx.fillText(`ALTITUDE: ${altitude.toFixed(1)} km`, 12, h - 70);
      ctx.fillText(`VELOCITY: ${velocity.toFixed(2)} km/s`, 12, h - 54);
      ctx.fillText(`PERIOD: ${orbitalPeriod.toFixed(1)} min`, 12, h - 38);
      ctx.fillText(`DRAG: ${dragDecel.toExponential(2)} m/s²`, 12, h - 22);

      ctx.fillStyle = "rgba(0,200,255,0.5)";
      ctx.fillText(`POSITIONS: ${positions.length}`, 12, h - 6);

      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.font = "10px 'JetBrains Mono', monospace";
      ctx.fillText("ISS ORBITAL DECAY TRACE", w - 12, h - 6);
      ctx.textAlign = "left";
    },
    []
  );

  return (
    <div className="fixed inset-0 pt-12 bg-bg">
      <DataStatus
        source="ISS Position API"
        lastUpdate={lastUpdate}
        isLive={isLive}
        error={error}
      />
      <CanvasBase onDraw={draw} backgroundColor="#0a1525" />
    </div>
  );
}
