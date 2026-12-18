import { normalizeSearchText } from '@/lib/hooks/use-search-store';

/**
 * Classic iterative Levenshtein edit distance between two strings.
 * Used to tolerate typos in course search queries.
 */
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  let curr = new Array<number>(n + 1);

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }

  return prev[n];
}

/**
 * Maximum edit distance tolerated for a query of the given length.
 * Short queries must match exactly; longer queries allow more slack.
 */
export function maxEditDistance(queryLength: number): number {
  if (queryLength <= 2) return 0;
  if (queryLength <= 5) return 1;
  return 2;
}

/**
 * Scores how well `query` matches `text` using fuzzy matching.
 * Returns `0` when there is no match, higher is better.
 *
 * - Exact substring match scores highest (1000 + length bonus).
 * - Otherwise the best matching word (or whole field) is scored by
 *   edit distance, provided it is within the tolerated threshold.
 */
export function fuzzyMatchScore(query: string, text: string): number {
  const q = normalizeSearchText(query).trim();
  const t = normalizeSearchText(text).trim();
  if (!q || !t) return 0;

  if (t === q) return 2000;
  if (t.includes(q)) return 1000 + q.length;

  const threshold = maxEditDistance(q.length);
  if (threshold === 0) return 0;

  const words = t.split(/[^a-z0-9]+/).filter(Boolean);
  let best = 0;

  for (const word of words) {
    // Compare against the word itself and against prefixes of similar length
    // so "tailor" still matches "tailoring".
    const candidates = [word];
    if (word.length > q.length) candidates.push(word.slice(0, q.length));

    for (const candidate of candidates) {
      const distance = levenshteinDistance(q, candidate);
      if (distance <= threshold) {
        best = Math.max(best, 500 - distance * 100);
      }
    }
  }

  return best;
}

/**
 * Returns the best fuzzy match score for a query across several fields.
 */
export function bestFuzzyScore(query: string, fields: (string | null | undefined)[]): number {
  let best = 0;
  for (const field of fields) {
    if (!field) continue;
    best = Math.max(best, fuzzyMatchScore(query, field));
  }
  return best;
}

/**
 * Filters and ranks items by fuzzy match score against the given fields.
 * Items with a score of 0 are dropped; the rest are sorted best-first.
 */
export function fuzzyFilter<T>(
  items: T[],
  query: string,
  getFields: (item: T) => (string | null | undefined)[],
): T[] {
  if (!query.trim()) return items;

  return items
    .map((item) => ({ item, score: bestFuzzyScore(query, getFields(item)) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item);
}
