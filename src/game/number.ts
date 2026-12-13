// Reading a number typed by a player, whatever their habits: "10000", "10 000", "10,000", "10.000" (German),
// "10’000" (Swiss), "1.5", "1,5" or "1e4". Pure and DOM-free.

/**
 * Parses a typed number. A single "," or "." followed by exactly three digits is read as a thousands separator
 * ("1.500" and "1,500" are both 1500), since estimates are mostly large counts; otherwise it is a decimal mark.
 * Returns null for anything that isn't a number.
 */
export function parseNumber(text: string): number | null {
  let s = text.trim().replace(/[\s  '’_]/g, "");
  if (!s) return null;
  if (/^\d+(\.\d+)?e\d+$/i.test(s)) return Number(s);
  const seps = s.match(/[.,]/g) ?? [];
  if (seps.length > 1) {
    const last = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
    const kinds = new Set(seps);
    if (kinds.size === 1) {
      // "1.000.000" or "1,000,000": all grouping, if every group has three digits.
      if (!/^\d{1,3}([.,]\d{3})+$/.test(s)) return null;
      s = s.replace(/[.,]/g, "");
    } else {
      // "1,234.5" or "1.234,5": the last mark is the decimal one.
      const int = s.slice(0, last).replace(/[.,]/g, "");
      s = `${int}.${s.slice(last + 1)}`;
    }
  } else if (seps.length === 1) {
    s = /^\d{1,3}[.,]\d{3}$/.test(s) ? s.replace(/[.,]/, "") : s.replace(",", ".");
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Writes a number for players: grouped thousands, at most 3 significant digits below 1000 (e.g. 0.25, 7.5, 180). */
export function formatEstimate(n: number): string {
  if (n >= 1000) return Math.round(n).toLocaleString("en-US");
  return String(Number(n.toPrecision(3)));
}
