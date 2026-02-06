"use client";

import { useEffect, useCallback, useMemo } from "react";
import { useRouter, usePathname } from "next/navigation";
import { PROJECT_COLORS } from "@/lib/color";

const VISUALIZATIONS = [
  { href: "/entropy", title: "PACKET ENTROPY", color: PROJECT_COLORS.entropy },
  { href: "/membrane", title: "BLOCKCHAIN MEMBRANE", color: PROJECT_COLORS.membrane },
  { href: "/interference", title: "RADIO INTERFERENCE", color: PROJECT_COLORS.interference },
  { href: "/wikigravity", title: "WIKIPEDIA GRAVITY", color: PROJECT_COLORS.wikigravity },
  { href: "/depgraph", title: "DEP CONSTELLATION", color: PROJECT_COLORS.depgraph },
  { href: "/seismic", title: "SEISMIC RESONANCE", color: PROJECT_COLORS.seismic },
];

export default function VisualizationNav() {
  const router = useRouter();
  const pathname = usePathname();
  const currentIdx = VISUALIZATIONS.findIndex((v) => v.href === pathname);

  const prev = useMemo(
    () => currentIdx === -1 ? VISUALIZATIONS[0] : VISUALIZATIONS[(currentIdx - 1 + VISUALIZATIONS.length) % VISUALIZATIONS.length],
    [currentIdx]
  );
  const next = useMemo(
    () => currentIdx === -1 ? VISUALIZATIONS[0] : VISUALIZATIONS[(currentIdx + 1) % VISUALIZATIONS.length],
    [currentIdx]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (currentIdx === -1) return;
      if (e.key === "ArrowLeft" || e.key === "[") {
        router.push(prev.href);
      } else if (e.key === "ArrowRight" || e.key === "]") {
        router.push(next.href);
      } else if (e.key === "Escape") {
        router.push("/");
      }
    },
    [router, prev.href, next.href, currentIdx]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (currentIdx === -1) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 font-mono text-[10px] tracking-wider">
      <button
        onClick={() => router.push(prev.href)}
        className="group flex items-center gap-2 px-3 py-1.5 rounded border border-white/10 bg-black/60 backdrop-blur-md hover:border-white/30 transition-all duration-300"
      >
        <span className="text-white/30 group-hover:text-white/70 transition-colors">&larr;</span>
        <span className="text-white/40 group-hover:text-white/80 transition-colors hidden sm:inline">
          {prev.title}
        </span>
      </button>

      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-black/40 backdrop-blur-md border border-white/5">
        {VISUALIZATIONS.map((v, i) => (
          <button
            key={v.href}
            onClick={() => router.push(v.href)}
            className="relative w-2 h-2 rounded-full transition-all duration-300"
            style={{
              backgroundColor: i === currentIdx ? v.color : "rgba(255,255,255,0.15)",
              boxShadow: i === currentIdx ? `0 0 8px ${v.color}80` : "none",
              transform: i === currentIdx ? "scale(1.4)" : "scale(1)",
            }}
            title={v.title}
          />
        ))}
      </div>

      <button
        onClick={() => router.push(next.href)}
        className="group flex items-center gap-2 px-3 py-1.5 rounded border border-white/10 bg-black/60 backdrop-blur-md hover:border-white/30 transition-all duration-300"
      >
        <span className="text-white/40 group-hover:text-white/80 transition-colors hidden sm:inline">
          {next.title}
        </span>
        <span className="text-white/30 group-hover:text-white/70 transition-colors">&rarr;</span>
      </button>
    </div>
  );
}
