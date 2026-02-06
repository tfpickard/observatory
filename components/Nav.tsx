"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Nav() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-12 flex items-center justify-between px-4 bg-black/80 backdrop-blur-sm border-b border-white/5">
      <div className="flex items-center gap-4">
        <Link
          href="/"
          className="font-mono text-sm font-bold tracking-widest text-white hover:text-neon-cyan transition-colors"
        >
          ALGORITHMIC OBSERVATORY
        </Link>
        {!isHome && (
          <Link
            href="/"
            className="font-mono text-xs text-gray-500 hover:text-neon-cyan transition-colors"
          >
            [HOME]
          </Link>
        )}
      </div>
      <a
        href="https://github.com"
        target="_blank"
        rel="noopener noreferrer"
        className="font-mono text-xs text-gray-500 hover:text-white transition-colors"
      >
        GITHUB
      </a>
    </nav>
  );
}
