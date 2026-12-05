/**
 * Typo tolerant command search (build plan, section 7).
 * Works on anything with an id, label, keywords and category, so the tests need no icons.
 */
import Fuse from "fuse.js";

export type Searchable = { id: string; label: string; keywords: string[]; category: string };

export type SearchResult<T> = {
  results: T[];
  /**
   * The word the search understood when the typed text was not found as written,
   * e.g. "Protect" for "protet". Null when the query matched as typed.
   */
  correctedTo: string | null;
};

/** Number of single letter edits (add, remove, swap one letter) to turn `a` into `b`. */
export function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
    }
    previous = current;
  }
  return previous[b.length];
}

/** Splits "Find and replace" into ["Find", "and", "replace"]. */
function words(text: string): string[] {
  return text.split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 0);
}

/** The word closest to the query, with its edit distance. Earlier words win ties. */
function closestWord(query: string, candidates: string[]): { word: string; distance: number } | null {
  let best: { word: string; distance: number } | null = null;
  for (const word of candidates) {
    const distance = editDistance(query, word.toLowerCase());
    if (best === null || distance < best.distance) best = { word, distance };
  }
  return best;
}

/**
 * Decides what the results header should say the search matched.
 * Returns null when the query appears as typed in the top result.
 */
function correctionFor(query: string, top: Searchable): string | null {
  const typed = query.toLowerCase();
  const foundAsTyped =
    top.label.toLowerCase().includes(typed) ||
    top.category.toLowerCase().includes(typed) ||
    top.keywords.some((keyword) => keyword.toLowerCase().includes(typed));
  if (foundAsTyped) return null;

  const fromLabel = closestWord(typed, words(top.label));
  const fromKeywords = closestWord(typed, top.keywords.flatMap(words));

  // Prefer a word from the label, because that is what the user sees in the result row.
  // Use a keyword only when the label is far off and a keyword is clearly closer ("lokc" -> "lock").
  const labelIsClose = fromLabel !== null && fromLabel.distance <= Math.ceil(typed.length / 2);
  if (fromLabel && (labelIsClose || !fromKeywords || fromLabel.distance <= fromKeywords.distance)) {
    return fromLabel.word;
  }
  return fromKeywords?.word ?? null;
}

/** Fuzzy search over label (counts most), keywords and category. */
export function searchTools<T extends Searchable>(query: string, items: T[]): SearchResult<T> {
  const trimmed = query.trim();
  if (trimmed.length === 0) return { results: [], correctedTo: null };

  const fuse = new Fuse(items, {
    keys: [
      { name: "label", weight: 0.6 },
      { name: "keywords", weight: 0.3 },
      { name: "category", weight: 0.1 },
    ],
    threshold: 0.4,
    ignoreLocation: true,
  });

  const results = fuse.search(trimmed).map((match) => match.item);
  if (results.length === 0) return { results, correctedTo: null };
  return { results, correctedTo: correctionFor(trimmed, results[0]) };
}

/** The "Most used" list shown when the search box is focused and empty. */
export function mostUsed<T extends Searchable>(
  usage: Record<string, number>,
  items: T[],
  limit = 5,
): T[] {
  return items
    .filter((item) => (usage[item.id] ?? 0) > 0)
    // Array.prototype.sort is stable, so equally used tools keep their catalog order.
    .sort((a, b) => (usage[b.id] ?? 0) - (usage[a.id] ?? 0))
    .slice(0, limit);
}
