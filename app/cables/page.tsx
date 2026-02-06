"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import CanvasBase from "@/components/CanvasBase";
import DataStatus from "@/components/DataStatus";

interface CablePoint { lat: number; lon: number; }
interface Cable {
  name: string;
  capacity: number; // Tbps
  path: CablePoint[];
  color: string;
  traffic: number; // 0-1
}
interface Packet {
  cableIdx: number;
  progress: number;
  speed: number;
  color: string;
}
interface Hub {
  name: string;
  lat: number;
  lon: number;
  connections: number;
}

// Major submarine cables (simplified paths)
const CABLES_DATA: Array<{ name: string; capacity: number; path: CablePoint[] }> = [
  { name: "TAT-14", capacity: 3.2, path: [{ lat: 40.7, lon: -74 }, { lat: 42, lon: -55 }, { lat: 47, lon: -30 }, { lat: 50, lon: -10 }, { lat: 51, lon: -5 }] },
  { name: "AC-1", capacity: 2.56, path: [{ lat: 40.7, lon: -74 }, { lat: 38, lon: -50 }, { lat: 40, lon: -25 }, { lat: 42, lon: -9 }] },
  { name: "AEConnect-1", capacity: 50, path: [{ lat: 40.7, lon: -74 }, { lat: 45, lon: -40 }, { lat: 50, lon: -15 }, { lat: 53, lon: -10 }] },
  { name: "MAREA", capacity: 200, path: [{ lat: 39, lon: -74.3 }, { lat: 38, lon: -45 }, { lat: 37, lon: -20 }, { lat: 37, lon: -8 }] },
  { name: "Dunant", capacity: 250, path: [{ lat: 40, lon: -74 }, { lat: 43, lon: -50 }, { lat: 46, lon: -25 }, { lat: 47, lon: -2 }] },
  { name: "APG", capacity: 54.8, path: [{ lat: 22.3, lon: 114.2 }, { lat: 18, lon: 112 }, { lat: 10.8, lon: 106.7 }, { lat: 1.3, lon: 103.8 }, { lat: 6, lon: 100 }] },
  { name: "SEA-ME-WE 5", capacity: 24, path: [{ lat: 1.3, lon: 103.8 }, { lat: 5, lon: 80 }, { lat: 12, lon: 60 }, { lat: 15, lon: 42 }, { lat: 30, lon: 32 }, { lat: 36, lon: 15 }, { lat: 43, lon: 5 }] },
  { name: "PEACE", capacity: 96, path: [{ lat: 34.7, lon: 137 }, { lat: 22.3, lon: 114.2 }, { lat: 1.3, lon: 103.8 }, { lat: 6, lon: 80 }, { lat: 12, lon: 44 }, { lat: 31, lon: 32 }, { lat: 36, lon: 15 }, { lat: 43, lon: 3 }] },
  { name: "FASTER", capacity: 60, path: [{ lat: 34.7, lon: 137 }, { lat: 40, lon: 170 }, { lat: 42, lon: -170 }, { lat: 38, lon: -140 }, { lat: 37.8, lon: -122.4 }] },
  { name: "Unity", capacity: 7.68, path: [{ lat: 34, lon: 137 }, { lat: 35, lon: 155 }, { lat: 37, lon: -175 }, { lat: 36, lon: -150 }, { lat: 34, lon: -120 }] },
  { name: "SxS", capacity: 72, path: [{ lat: 34.7, lon: 137 }, { lat: 38, lon: 160 }, { lat: 45, lon: -175 }, { lat: 48, lon: -150 }, { lat: 48.5, lon: -125 }] },
  { name: "SACS", capacity: 40, path: [{ lat: -6, lon: 12 }, { lat: -15, lon: 0 }, { lat: -20, lon: -20 }, { lat: -23, lon: -43 }] },
  { name: "EllaLink", capacity: 72, path: [{ lat: 39, lon: -9 }, { lat: 30, lon: -20 }, { lat: 15, lon: -25 }, { lat: -3, lon: -38 }] },
  { name: "AAE-1", capacity: 40, path: [{ lat: 22.3, lon: 114.2 }, { lat: 10, lon: 108 }, { lat: 1.3, lon: 103.8 }, { lat: 6, lon: 80 }, { lat: 12, lon: 44 }, { lat: 30, lon: 32 }, { lat: 37, lon: 10 }, { lat: 43, lon: 5 }] },
  { name: "Havhingsten", capacity: 14.4, path: [{ lat: 56, lon: 12 }, { lat: 57, lon: 6 }, { lat: 58, lon: -3 }] },
  { name: "SAEx1", capacity: 12.8, path: [{ lat: -34, lon: 18 }, { lat: -35, lon: 40 }, { lat: -20, lon: 57 }, { lat: 6, lon: 73 }] },
  { name: "Curie", capacity: 72, path: [{ lat: 34, lon: -118 }, { lat: 25, lon: -110 }, { lat: 10, lon: -95 }, { lat: -5, lon: -82 }, { lat: -12, lon: -77 }, { lat: -33, lon: -72 }] },
  { name: "JGA-S", capacity: 21.6, path: [{ lat: 35, lon: 140 }, { lat: 25, lon: 142 }, { lat: 13, lon: 144.5 }] },
];

const HUBS: Hub[] = [
  { name: "New York", lat: 40.7, lon: -74, connections: 8 },
  { name: "London", lat: 51, lon: -0.1, connections: 7 },
  { name: "Singapore", lat: 1.3, lon: 103.8, connections: 9 },
  { name: "Hong Kong", lat: 22.3, lon: 114.2, connections: 6 },
  { name: "Tokyo", lat: 34.7, lon: 137, connections: 7 },
  { name: "Marseille", lat: 43, lon: 5, connections: 6 },
  { name: "Mumbai", lat: 19, lon: 73, connections: 5 },
  { name: "Los Angeles", lat: 34, lon: -118, connections: 5 },
  { name: "São Paulo", lat: -23, lon: -43, connections: 3 },
  { name: "Cape Town", lat: -34, lon: 18, connections: 3 },
];

const CONTINENTS: number[][][] = [
  [[-130,50],[-125,60],[-110,65],[-95,70],[-80,65],[-60,50],[-65,45],[-75,30],[-80,25],[-85,30],[-95,25],[-105,20],[-115,30],[-125,40],[-130,50]],
  [[-80,10],[-75,5],[-70,-5],[-60,-5],[-50,0],[-35,-5],[-35,-15],[-40,-22],[-50,-25],[-55,-30],[-60,-40],[-65,-55],[-70,-45],[-75,-15],[-80,10]],
  [[-10,35],[0,40],[5,45],[10,55],[25,60],[30,70],[40,65],[30,55],[28,45],[25,35],[10,38],[0,38],[-10,35]],
  [[-15,15],[-5,5],[5,5],[10,0],[20,-5],[30,-10],[35,-25],[30,-35],[20,-35],[15,-25],[10,-5],[0,5],[-5,5],[-15,5],[-15,15]],
  [[25,35],[35,35],[45,25],[60,25],[70,20],[80,15],[90,20],[100,15],[105,10],[110,20],[120,25],[130,35],[140,40],[145,50],[150,60],[170,65],[180,65],[180,70],[140,70],[120,70],[90,75],[70,72],[55,65],[40,65],[28,45],[25,35]],
  [[115,-15],[130,-12],[140,-15],[150,-22],[150,-30],[145,-38],[135,-35],[130,-30],[115,-25],[115,-15]],
];

export default function CablesPage() {
  const cablesRef = useRef<Cable[]>([]);
  const packetsRef = useRef<Packet[]>([]);
  const mouseRef = useRef<{ x: number; y: number }>({ x: -1, y: -1 });
  const hoverCableRef = useRef<number>(-1);
  const totalBandwidthRef = useRef(0);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [error] = useState<string | null>(null);

  useEffect(() => {
    // Initialize cables with traffic simulation
    const cables: Cable[] = CABLES_DATA.map((c) => {
      const hue = Math.min(240, (c.capacity / 250) * 240);
      return {
        ...c,
        color: `hsl(${hue}, 80%, 50%)`,
        traffic: 0.3 + Math.random() * 0.7,
      };
    });
    cablesRef.current = cables;
    totalBandwidthRef.current = cables.reduce((s, c) => s + c.capacity, 0);

    // Initialize packets
    const packets: Packet[] = [];
    for (let ci = 0; ci < cables.length; ci++) {
      const packetCount = Math.max(3, Math.floor(cables[ci].traffic * 8));
      for (let p = 0; p < packetCount; p++) {
        packets.push({
          cableIdx: ci,
          progress: Math.random(),
          speed: 0.002 + Math.random() * 0.003,
          color: cables[ci].color,
        });
      }
    }
    packetsRef.current = packets;
    setIsLive(true);
    setLastUpdate(Date.now());

    // Simulate traffic changes
    const interval = setInterval(() => {
      for (const cable of cablesRef.current) {
        cable.traffic = Math.max(0.1, Math.min(1, cable.traffic + (Math.random() - 0.5) * 0.1));
      }
      // Spawn/remove packets based on traffic
      const currentPackets = packetsRef.current;
      if (currentPackets.length < 400 && Math.random() < 0.3) {
        const ci = Math.floor(Math.random() * cables.length);
        currentPackets.push({
          cableIdx: ci,
          progress: 0,
          speed: 0.002 + Math.random() * 0.003,
          color: cables[ci].color,
        });
      }
      setLastUpdate(Date.now());
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      const t = time / 1000;

      // Deep ocean background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, "#050a18");
      bgGrad.addColorStop(1, "#0a1030");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const toX = (lon: number) => ((lon + 180) / 360) * w;
      const toY = (lat: number) => ((90 - lat) / 180) * h;

      // Draw continents
      ctx.fillStyle = "rgba(15,20,35,0.8)";
      ctx.strokeStyle = "rgba(40,60,100,0.2)";
      ctx.lineWidth = 0.5;
      for (const continent of CONTINENTS) {
        ctx.beginPath();
        for (let i = 0; i < continent.length; i++) {
          const x = toX(continent[i][0]);
          const y = toY(continent[i][1]);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Check hover
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      let hoveredCable = -1;

      // Draw cables
      const cables = cablesRef.current;
      for (let ci = 0; ci < cables.length; ci++) {
        const cable = cables[ci];
        const path = cable.path;
        if (path.length < 2) continue;

        // Draw cable path as smooth curve
        const hue = Math.min(240, (cable.capacity / 250) * 240);
        const baseAlpha = 0.3 + cable.traffic * 0.3;

        // Glow
        ctx.strokeStyle = `hsla(${hue}, 80%, 50%, ${baseAlpha * 0.3})`;
        ctx.lineWidth = 4 + cable.traffic * 3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(toX(path[0].lon), toY(path[0].lat));
        for (let i = 1; i < path.length; i++) {
          ctx.lineTo(toX(path[i].lon), toY(path[i].lat));
        }
        ctx.stroke();

        // Core line
        ctx.strokeStyle = `hsla(${hue}, 80%, 60%, ${baseAlpha})`;
        ctx.lineWidth = 1 + (cable.capacity / 250) * 2;
        ctx.beginPath();
        ctx.moveTo(toX(path[0].lon), toY(path[0].lat));
        for (let i = 1; i < path.length; i++) {
          ctx.lineTo(toX(path[i].lon), toY(path[i].lat));
        }
        ctx.stroke();

        // Check hover (simple distance to line segments)
        if (mx >= 0) {
          for (let i = 0; i < path.length - 1; i++) {
            const x1 = toX(path[i].lon), y1 = toY(path[i].lat);
            const x2 = toX(path[i + 1].lon), y2 = toY(path[i + 1].lat);
            const dx = x2 - x1, dy = y2 - y1;
            const len2 = dx * dx + dy * dy;
            if (len2 === 0) continue;
            const t2 = Math.max(0, Math.min(1, ((mx - x1) * dx + (my - y1) * dy) / len2));
            const px = x1 + t2 * dx, py = y1 + t2 * dy;
            const dist = Math.sqrt((mx - px) ** 2 + (my - py) ** 2);
            if (dist < 8) { hoveredCable = ci; break; }
          }
        }
      }
      hoverCableRef.current = hoveredCable;

      // Highlight hovered cable
      if (hoveredCable >= 0) {
        const cable = cables[hoveredCable];
        const path = cable.path;
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(toX(path[0].lon), toY(path[0].lat));
        for (let i = 1; i < path.length; i++) {
          ctx.lineTo(toX(path[i].lon), toY(path[i].lat));
        }
        ctx.stroke();

        // Tooltip
        ctx.fillStyle = "rgba(10,15,30,0.9)";
        ctx.strokeStyle = "rgba(100,150,255,0.5)";
        ctx.lineWidth = 1;
        const tx = mx + 15, ty = my - 40;
        ctx.fillRect(tx, ty, 180, 50);
        ctx.strokeRect(tx, ty, 180, 50);
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.font = "11px 'JetBrains Mono', monospace";
        ctx.fillText(cable.name, tx + 8, ty + 16);
        ctx.fillStyle = "rgba(100,180,255,0.8)";
        ctx.font = "10px 'JetBrains Mono', monospace";
        ctx.fillText(`Capacity: ${cable.capacity} Tbps`, tx + 8, ty + 30);
        ctx.fillText(`Load: ${(cable.traffic * 100).toFixed(0)}%`, tx + 8, ty + 43);
      }

      // Update and draw packets
      const packets = packetsRef.current;
      for (const pkt of packets) {
        pkt.progress += pkt.speed;
        if (pkt.progress >= 1) {
          pkt.progress = 0;
          // Optionally reassign to random cable
          if (Math.random() < 0.1) {
            pkt.cableIdx = Math.floor(Math.random() * cables.length);
            pkt.color = cables[pkt.cableIdx].color;
          }
        }
        const cable = cables[pkt.cableIdx];
        if (!cable) continue;
        const path = cable.path;
        // Interpolate position along cable path
        const totalSegs = path.length - 1;
        const segFloat = pkt.progress * totalSegs;
        const segIdx = Math.min(Math.floor(segFloat), totalSegs - 1);
        const segT = segFloat - segIdx;
        const p1 = path[segIdx];
        const p2 = path[segIdx + 1] || path[segIdx];
        const px = toX(p1.lon + (p2.lon - p1.lon) * segT);
        const py = toY(p1.lat + (p2.lat - p1.lat) * segT);

        // Glow
        const grad = ctx.createRadialGradient(px, py, 0, px, py, 6);
        grad.addColorStop(0, `rgba(150,200,255,0.6)`);
        grad.addColorStop(1, `rgba(150,200,255,0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();

        // Dot
        ctx.fillStyle = "rgba(200,230,255,0.9)";
        ctx.beginPath();
        ctx.arc(px, py, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw hubs
      for (const hub of HUBS) {
        const hx = toX(hub.lon);
        const hy = toY(hub.lat);
        const pulseR = 4 + hub.connections * 0.5 + Math.sin(t * 2 + hub.connections) * 1;
        const hubGrad = ctx.createRadialGradient(hx, hy, 0, hx, hy, pulseR * 2.5);
        hubGrad.addColorStop(0, "rgba(100,200,255,0.7)");
        hubGrad.addColorStop(0.5, "rgba(100,200,255,0.2)");
        hubGrad.addColorStop(1, "rgba(100,200,255,0)");
        ctx.fillStyle = hubGrad;
        ctx.beginPath();
        ctx.arc(hx, hy, pulseR * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(200,230,255,0.9)";
        ctx.beginPath();
        ctx.arc(hx, hy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // HUD
      const busiestIdx = cables.reduce((maxI, c, i, arr) =>
        c.traffic * c.capacity > arr[maxI].traffic * arr[maxI].capacity ? i : maxI, 0);
      const busiest = cables[busiestIdx];

      ctx.fillStyle = "rgba(100,180,255,0.8)";
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.textAlign = "left";
      ctx.fillText("SUBMARINE CABLE NETWORK", 12, h - 70);
      ctx.fillText(`CABLES: ${cables.length}`, 12, h - 54);
      ctx.fillText(`TOTAL BANDWIDTH: ${totalBandwidthRef.current.toFixed(0)} Tbps`, 12, h - 38);
      ctx.fillText(`PACKETS: ${packets.length}`, 12, h - 22);

      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.font = "10px 'JetBrains Mono', monospace";
      if (busiest) {
        ctx.fillText(`BUSIEST: ${busiest.name}`, w - 12, h - 38);
        ctx.fillText(`${(busiest.traffic * busiest.capacity).toFixed(1)} Tbps`, w - 12, h - 22);
      }
      ctx.textAlign = "left";
    },
    []
  );

  const handleMouseMove = useCallback((x: number, y: number) => {
    mouseRef.current = { x, y };
  }, []);

  return (
    <div className="fixed inset-0 pt-12 bg-bg">
      <DataStatus
        source="Submarine Cable Data"
        lastUpdate={lastUpdate}
        isLive={isLive}
        error={error}
      />
      <CanvasBase
        onDraw={draw}
        onMouseMove={handleMouseMove}
        backgroundColor="#050a18"
      />
    </div>
  );
}
