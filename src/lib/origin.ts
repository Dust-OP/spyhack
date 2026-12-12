import type { Report } from "./case.ts";

// Finds reports that copy each other's wording, so one story posted many times counts
// as one source. This measures how much of the shorter text appears in the longer one
// (Broder's "containment"). It does not catch the same story told in new words.

const RUN = 3;
const COPY_AT = 0.5;
/** Very short texts share wording by chance, so they are never linked. */
const MIN_RUNS = 4;
const DENIES = /\b(not|no|never|false|fake|hoax|untrue|denied|denies|deny|incorrect|wrong)\b|n't\b/i;

function runs(text: string) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+(?:\.\p{N}+)*/gu) ?? [];
  return new Set(words.slice(0, Math.max(0, words.length - RUN + 1)).map((_, i) => words.slice(i, i + RUN).join(" ")));
}

/** Share of the shorter text's three-word runs that the other text also has, from 0 to 1. */
export function sharedWording(a: string, b: string) {
  const [short, long] = [runs(a), runs(b)].sort((x, y) => x.size - y.size);
  if (short.size < MIN_RUNS) return 0;
  return [...short].filter((r) => long.has(r)).length / short.size;
}

/** A report that quotes a story in order to deny it is not a copy of it. */
const isCopy = (a: Report, b: Report) => sharedWording(a.text, b.text) >= COPY_AT && DENIES.test(a.text) === DENIES.test(b.text);

/**
 * Fills in `repeats` for copies nobody has marked. The original is the earliest dated
 * report, or the first one listed if none has a date. A person's own choice always wins.
 */
export function linkCopies(reports: Report[]): Report[] {
  const when = (r: Report) => (r.published ? Date.parse(r.published) : NaN) || Number.MAX_VALUE;
  const order = [...reports].sort((a, b) => when(a) - when(b));
  return reports.map((r) => {
    if (r.repeats || r.original) return r;
    const source = order.slice(0, order.indexOf(r)).find((x) => isCopy(x, r));
    return source ? { ...r, repeats: source.id, shared: sharedWording(source.text, r.text) } : r;
  });
}
