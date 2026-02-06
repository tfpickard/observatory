"use client";

interface DataStatusProps {
  source: string;
  lastUpdate: number | null;
  isLive: boolean;
  error?: string | null;
}

export default function DataStatus({ source, lastUpdate, isLive, error }: DataStatusProps) {
  const timeAgo = lastUpdate
    ? Math.floor((Date.now() - lastUpdate) / 1000)
    : null;

  return (
    <div className="absolute top-16 left-4 z-10 font-mono text-xs">
      <div
        className="p-3 rounded-lg space-y-1.5"
        style={{
          background: "rgba(0,0,0,0.5)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        <div className="flex items-center gap-2">
          {isLive && !error ? (
            <>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
              </span>
              <span className="text-green-400 tracking-wider text-[10px]">CONNECTED</span>
            </>
          ) : (
            <>
              <span className="h-2 w-2 rounded-full bg-yellow-500 animate-pulse" />
              <span className="text-yellow-400 tracking-wider text-[10px]">
                {error ? "ERROR" : "CONNECTING"}
              </span>
            </>
          )}
        </div>

        <div className="text-gray-500 text-[10px] tracking-wider">
          SRC: <span className="text-gray-400">{source}</span>
        </div>

        {timeAgo !== null && (
          <div className="text-gray-600 text-[10px]">
            LAST: {timeAgo}s ago
          </div>
        )}

        {error && (
          <div
            className="text-red-400/80 text-[10px] max-w-[180px] truncate pt-1 border-t border-white/5"
            title={error}
          >
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
