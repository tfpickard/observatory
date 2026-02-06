import { NextResponse } from "next/server";

let cache: { data: unknown; timestamp: number } | null = null;
const CACHE_TTL = 10000; // 10 seconds

export async function GET() {
  // Return cached data if fresh
  if (cache && Date.now() - cache.timestamp < CACHE_TTL) {
    return NextResponse.json(cache.data);
  }

  try {
    // Bounding box: continental US
    const res = await fetch(
      "https://opensky-network.org/api/states/all?lamin=24&lomin=-125&lamax=50&lomax=-66",
      {
        headers: { Accept: "application/json" },
        next: { revalidate: 10 },
      }
    );

    if (!res.ok) {
      throw new Error(`OpenSky API returned ${res.status}`);
    }

    const data = await res.json();
    cache = { data, timestamp: Date.now() };
    return NextResponse.json(data);
  } catch (error) {
    // Return cached data even if stale, or error
    if (cache) {
      return NextResponse.json(cache.data);
    }
    return NextResponse.json(
      { error: "Failed to fetch aircraft data", states: [] },
      { status: 502 }
    );
  }
}
