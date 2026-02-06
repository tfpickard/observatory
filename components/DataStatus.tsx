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
    <div className="absolute top-16 left-4 z-10 font-mono text-xs space-y-1">
      <div className="flex items-center gap-2">
        {isLive && !error ? (
          <>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
            </span>
            <span className="text-green-400">LIVE</span>
          </>
        ) : (
          <>
            <span className="h-2 w-2 rounded-full bg-yellow-500" />
            <span className="text-yellow-400">{error ? "ERROR" : "CONNECTING"}</span>
          </>
        )}
      </div>
      <div className="text-gray-500">
        SRC: {source}
      </div>
      {timeAgo !== null && (
        <div className="text-gray-600">
          {timeAgo}s ago
        </div>
      )}
      {error && (
        <div className="text-red-400 max-w-[200px] truncate" title={error}>
          {error}
        </div>
      )}
    </div>
  );
}
