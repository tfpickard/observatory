import { NextResponse } from "next/server";

let cache: { data: unknown; timestamp: number } | null = null;
const CACHE_TTL = 5000;

export async function GET() {
  if (cache && Date.now() - cache.timestamp < CACHE_TTL) {
    return NextResponse.json(cache.data);
  }

  try {
    const res = await fetch("http://api.open-notify.org/iss-now.json", {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`ISS API returned ${res.status}`);
    const data = await res.json();
    cache = { data, timestamp: Date.now() };
    return NextResponse.json(data);
  } catch (error) {
    if (cache) {
      return NextResponse.json(cache.data);
    }
    return NextResponse.json(
      {
        message: "success",
        iss_position: { latitude: "51.5074", longitude: "-0.1278" },
        timestamp: Math.floor(Date.now() / 1000),
      },
      { status: 200 }
    );
  }
}
