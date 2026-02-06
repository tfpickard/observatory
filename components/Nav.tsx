"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PROJECT_COLORS } from "@/lib/color";

const VIZ_NAMES: Record<string, { title: string; color: string }> = {
  "/entropy": { title: "PACKET ENTROPY", color: PROJECT_COLORS.entropy },
  "/membrane": { title: "BLOCKCHAIN MEMBRANE", color: PROJECT_COLORS.membrane },
  "/interference": { title: "RADIO INTERFERENCE", color: PROJECT_COLORS.interference },
  "/wikigravity": { title: "WIKIPEDIA GRAVITY", color: PROJECT_COLORS.wikigravity },
  "/depgraph": { title: "DEP CONSTELLATION", color: PROJECT_COLORS.depgraph },
  "/seismic": { title: "SEISMIC RESONANCE", color: PROJECT_COLORS.seismic },
};

export default function Nav() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const currentViz = VIZ_NAMES[pathname];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-12 flex items-center justify-between px-4 bg-black/70 backdrop-blur-md border-b border-white/5">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="font-mono text-xs font-bold tracking-[0.2em] text-white/80 hover:text-neon-cyan transition-colors duration-300"
        >
          A.O
        </Link>

        {currentViz && (
          <>
            <span className="text-white/10 text-xs">/</span>
            <span
              className="font-mono text-xs font-medium tracking-wider"
              style={{ color: currentViz.color }}
            >
              {currentViz.title}
            </span>
          </>
        )}

        {!isHome && (
          <Link
            href="/"
            className="font-mono text-[10px] text-gray-600 hover:text-neon-cyan transition-colors ml-2 px-2 py-0.5 rounded border border-white/5 hover:border-white/20"
          >
            ESC
          </Link>
        )}
      </div>

      <div className="flex items-center gap-4">
        {currentViz && (
          <span className="flex items-center gap-1.5 font-mono text-[10px]">
            <span className="relative flex h-1.5 w-1.5">
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ backgroundColor: currentViz.color }}
              />
              <span
                className="relative inline-flex rounded-full h-1.5 w-1.5"
                style={{ backgroundColor: currentViz.color }}
              />
            </span>
            <span className="text-gray-500">LIVE</span>
          </span>
        )}
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[10px] text-gray-600 hover:text-white transition-colors tracking-wider"
        >
          GITHUB
        </a>
      </div>
    </nav>
  );
}
