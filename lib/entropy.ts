export function shannonEntropy(distribution: number[]): number {
  const total = distribution.reduce((a, b) => a + b, 0);
  if (total === 0) return 0;

  return -distribution.reduce((entropy, count) => {
    if (count === 0) return entropy;
    const p = count / total;
    return entropy + p * Math.log2(p);
  }, 0);
}

export function normalizedEntropy(distribution: number[]): number {
  const n = distribution.filter((x) => x > 0).length;
  if (n <= 1) return 0;
  const maxEntropy = Math.log2(n);
  return shannonEntropy(distribution) / maxEntropy;
}
