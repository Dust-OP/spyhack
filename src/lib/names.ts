import nlp from "compromise";

// Finds people and places with compromise, a word-list and grammar library that runs in
// the browser. It makes mistakes, so treat what it finds as a suggestion.

const cache = new Map<string, { name: string; type: "person" | "place" }[]>();
/** Ordinary words that the library sometimes reads as a name. */
const NOT_NAMES = /^(?:january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i;
const tidy = (s: string) => s.replace(/^(?:the|dr|mr|mrs|ms)\.?\s+/i, "").replace(/['’]s$/, "").replace(/^[^\p{L}]+|[^\p{L}\p{N}]+$/gu, "");

/** `known` holds names already found by our own patterns, so part of a company name is not called a place. */
export function peopleAndPlaces(sentence: string, known: string[] = []) {
  const key = `${sentence}|${known.join("|")}`;
  const before = cache.get(key);
  if (before) return before;
  const doc = nlp(sentence);
  const pick = (found: string[], type: "person" | "place") =>
    found.map(tidy).filter((n) => /^\p{Lu}/u.test(n) && !NOT_NAMES.test(n) && (type === "place" || n.includes(" ")) && !known.some((k) => k.includes(n))).map((name) => ({ name, type }));
  const all = [...pick(doc.people().out("array"), "person"), ...pick(doc.places().out("array"), "place")];
  const result = all.filter((x, i) => all.findIndex((y) => y.name === x.name) === i);
  if (cache.size > 5000) cache.clear();
  cache.set(key, result);
  return result;
}
