const STOP_WORDS = new Set([
  "the", "a", "an", "is", "are", "was", "were", "be", "been", "being",
  "have", "has", "had", "do", "does", "did", "will", "would", "could",
  "should", "may", "might", "shall", "can", "need", "dare", "ought",
  "used", "to", "of", "in", "for", "on", "with", "at", "by", "from",
  "as", "into", "through", "during", "before", "after", "above", "below",
  "between", "out", "off", "over", "under", "again", "further", "then",
  "once", "here", "there", "when", "where", "why", "how", "all", "both",
  "each", "few", "more", "most", "other", "some", "such", "no", "nor",
  "not", "only", "own", "same", "so", "than", "too", "very", "just",
  "because", "but", "and", "or", "if", "while", "about", "up", "it",
  "its", "this", "that", "these", "those", "i", "me", "my", "we", "our",
  "you", "your", "he", "him", "his", "she", "her", "they", "them", "what",
  "which", "who", "whom", "s", "t", "don", "re", "ve", "ll", "d", "m",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

export function computeTfIdf(documents: string[]): number[][] {
  const tokenized = documents.map(tokenize);
  const vocab = new Map<string, number>();
  let vocabIdx = 0;
  for (const doc of tokenized) {
    for (const token of doc) {
      if (!vocab.has(token)) {
        vocab.set(token, vocabIdx++);
      }
    }
  }
  const N = documents.length;
  const df = new Float32Array(vocabIdx);
  for (const doc of tokenized) {
    const seen = new Set<string>();
    for (const token of doc) {
      if (!seen.has(token)) {
        df[vocab.get(token)!]++;
        seen.add(token);
      }
    }
  }
  const vectors: number[][] = [];
  for (const doc of tokenized) {
    const tf = new Float32Array(vocabIdx);
    for (const token of doc) {
      tf[vocab.get(token)!]++;
    }
    const vec = new Array(vocabIdx);
    for (let i = 0; i < vocabIdx; i++) {
      vec[i] = tf[i] > 0 ? (1 + Math.log(tf[i])) * Math.log(N / (1 + df[i])) : 0;
    }
    vectors.push(vec);
  }
  return vectors;
}

export function cosineSimilarity(vec1: number[], vec2: number[]): number {
  let dot = 0, mag1 = 0, mag2 = 0;
  const len = Math.min(vec1.length, vec2.length);
  for (let i = 0; i < len; i++) {
    dot += vec1[i] * vec2[i];
    mag1 += vec1[i] * vec1[i];
    mag2 += vec2[i] * vec2[i];
  }
  const denom = Math.sqrt(mag1) * Math.sqrt(mag2);
  return denom > 0 ? dot / denom : 0;
}

export function tsne2D(
  vectors: number[][],
  iterations: number = 200,
  perplexity: number = 5
): Array<{ x: number; y: number }> {
  const n = vectors.length;
  if (n === 0) return [];

  // Compute pairwise distances
  const dist = new Float32Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let d = 0;
      for (let k = 0; k < vectors[i].length; k++) {
        const diff = (vectors[i][k] || 0) - (vectors[j][k] || 0);
        d += diff * diff;
      }
      dist[i * n + j] = d;
      dist[j * n + i] = d;
    }
  }

  // Compute affinities with perplexity
  const P = new Float32Array(n * n);
  for (let i = 0; i < n; i++) {
    let beta = 1.0;
    let betaMin = -Infinity;
    let betaMax = Infinity;
    const target = Math.log(perplexity);

    for (let iter = 0; iter < 50; iter++) {
      let sumP = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        P[i * n + j] = Math.exp(-dist[i * n + j] * beta);
        sumP += P[i * n + j];
      }
      if (sumP < 1e-10) sumP = 1e-10;
      let entropy = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        P[i * n + j] /= sumP;
        if (P[i * n + j] > 1e-10) {
          entropy -= P[i * n + j] * Math.log(P[i * n + j]);
        }
      }
      const diff = entropy - target;
      if (Math.abs(diff) < 1e-5) break;
      if (diff > 0) {
        betaMin = beta;
        beta = betaMax === Infinity ? beta * 2 : (beta + betaMax) / 2;
      } else {
        betaMax = beta;
        beta = betaMin === -Infinity ? beta / 2 : (beta + betaMin) / 2;
      }
    }
  }

  // Symmetrize
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const avg = (P[i * n + j] + P[j * n + i]) / (2 * n);
      P[i * n + j] = avg;
      P[j * n + i] = avg;
    }
  }

  // Initialize Y randomly
  const Y = Array.from({ length: n }, () => ({
    x: (Math.random() - 0.5) * 2,
    y: (Math.random() - 0.5) * 2,
  }));
  const gains = Array.from({ length: n }, () => ({ x: 1, y: 1 }));
  const prevDy = Array.from({ length: n }, () => ({ x: 0, y: 0 }));

  const lr = 100;
  const momentum = 0.8;

  for (let iter = 0; iter < iterations; iter++) {
    // Compute Q (t-distribution)
    const qNum = new Float32Array(n * n);
    let sumQ = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = Y[i].x - Y[j].x;
        const dy = Y[i].y - Y[j].y;
        const d = 1 / (1 + dx * dx + dy * dy);
        qNum[i * n + j] = d;
        qNum[j * n + i] = d;
        sumQ += 2 * d;
      }
    }
    if (sumQ < 1e-10) sumQ = 1e-10;

    // Gradient
    for (let i = 0; i < n; i++) {
      let gx = 0, gy = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const q = qNum[i * n + j] / sumQ;
        const mult = 4 * (P[i * n + j] - q) * qNum[i * n + j];
        gx += mult * (Y[i].x - Y[j].x);
        gy += mult * (Y[i].y - Y[j].y);
      }
      // Adaptive gains
      gains[i].x = (Math.sign(gx) !== Math.sign(prevDy[i].x)) ? gains[i].x + 0.2 : Math.max(0.01, gains[i].x * 0.8);
      gains[i].y = (Math.sign(gy) !== Math.sign(prevDy[i].y)) ? gains[i].y + 0.2 : Math.max(0.01, gains[i].y * 0.8);

      prevDy[i].x = momentum * prevDy[i].x - lr * gains[i].x * gx;
      prevDy[i].y = momentum * prevDy[i].y - lr * gains[i].y * gy;
      Y[i].x += prevDy[i].x;
      Y[i].y += prevDy[i].y;
    }

    // Center
    let cx = 0, cy = 0;
    for (let i = 0; i < n; i++) { cx += Y[i].x; cy += Y[i].y; }
    cx /= n; cy /= n;
    for (let i = 0; i < n; i++) { Y[i].x -= cx; Y[i].y -= cy; }
  }

  return Y;
}
