import { NextRequest, NextResponse } from "next/server";

const pkgCache = new Map<string, { data: unknown; timestamp: number }>();
const CACHE_TTL = 300000; // 5 minutes

export async function GET(request: NextRequest) {
  const pkg = request.nextUrl.searchParams.get("pkg");
  if (!pkg) {
    return NextResponse.json({ error: "Missing pkg parameter" }, { status: 400 });
  }

  // Check cache
  const cached = pkgCache.get(pkg);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return NextResponse.json(cached.data);
  }

  try {
    // Fetch package info and download stats in parallel
    const [pkgRes, downloadsRes] = await Promise.all([
      fetch(`https://registry.npmjs.org/${encodeURIComponent(pkg)}`, {
        headers: { Accept: "application/json" },
      }),
      fetch(
        `https://api.npmjs.org/downloads/point/last-month/${encodeURIComponent(pkg)}`,
        { headers: { Accept: "application/json" } }
      ).catch(() => null),
    ]);

    if (!pkgRes.ok) {
      throw new Error(`npm registry returned ${pkgRes.status}`);
    }

    const pkgData = await pkgRes.json();
    const latestVersion =
      pkgData["dist-tags"]?.latest || Object.keys(pkgData.versions || {}).pop();
    const latest = pkgData.versions?.[latestVersion] || {};

    let downloads = 0;
    if (downloadsRes && downloadsRes.ok) {
      const dlData = await downloadsRes.json();
      downloads = dlData.downloads || 0;
    }

    const result = {
      name: pkgData.name,
      description: pkgData.description || "",
      version: latestVersion,
      dependencies: latest.dependencies || {},
      downloads,
    };

    pkgCache.set(pkg, { data: result, timestamp: Date.now() });

    // Limit cache size
    if (pkgCache.size > 200) {
      const firstKey = pkgCache.keys().next().value;
      if (firstKey) pkgCache.delete(firstKey);
    }

    return NextResponse.json(result);
  } catch (error) {
    if (cached) {
      return NextResponse.json(cached.data);
    }
    return NextResponse.json(
      { error: "Failed to fetch package data", name: pkg, dependencies: {}, downloads: 0 },
      { status: 502 }
    );
  }
}
