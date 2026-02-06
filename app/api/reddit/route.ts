import { NextResponse } from "next/server";

let cache: { data: unknown; timestamp: number } | null = null;
const CACHE_TTL = 300000; // 5 minutes

const SUBREDDITS = [
  "technology", "science", "programming", "gaming", "worldnews",
  "philosophy", "art", "music", "news", "politics",
];

export async function GET() {
  if (cache && Date.now() - cache.timestamp < CACHE_TTL) {
    return NextResponse.json(cache.data);
  }

  try {
    const results = await Promise.allSettled(
      SUBREDDITS.map(async (sub) => {
        const res = await fetch(
          `https://www.reddit.com/r/${sub}/hot.json?limit=25`,
          {
            headers: {
              "User-Agent": "AlgorithmicObservatory/1.0",
              Accept: "application/json",
            },
          }
        );
        if (!res.ok) throw new Error(`Reddit ${sub}: ${res.status}`);
        const data = await res.json();
        return (data.data?.children || []).map(
          (c: { data: { title: string; score: number; num_comments: number; permalink: string; subreddit: string } }) => ({
            title: c.data.title,
            score: c.data.score,
            num_comments: c.data.num_comments,
            permalink: c.data.permalink,
            subreddit: c.data.subreddit,
          })
        );
      })
    );

    const posts = results
      .filter((r): r is PromiseFulfilledResult<unknown[]> => r.status === "fulfilled")
      .flatMap((r) => r.value);

    if (posts.length > 0) {
      cache = { data: { posts }, timestamp: Date.now() };
      return NextResponse.json({ posts });
    }
    throw new Error("No data from any subreddit");
  } catch (error) {
    if (cache) return NextResponse.json(cache.data);
    // Return simulated data
    const simulated = SUBREDDITS.flatMap((sub) =>
      Array.from({ length: 10 }, (_, i) => ({
        title: `Sample post ${i + 1} about ${sub} topics and trends in ${sub}`,
        score: Math.floor(Math.random() * 10000) + 100,
        num_comments: Math.floor(Math.random() * 500) + 10,
        permalink: `/r/${sub}/comments/example${i}`,
        subreddit: sub,
      }))
    );
    return NextResponse.json({ posts: simulated });
  }
}
