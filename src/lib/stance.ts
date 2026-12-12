import { sentences } from "./entities.ts";

// Reads whether a sentence supports or denies a claim, without an AI model. It looks for
// the claim's words, then for a denial that covers them. The denial words follow the
// NegEx method, as used by negspacy. It cannot match different words for the same thing.

export type Reading = { stance: "supports" | "contradicts" | "unclear" | "unrelated"; quote: string };

const STOP = new Set(
  "the a an and or of in on at to from by with was were is are be been has have had there that this it its their his her for as no not any".split(" "),
);
const IRREGULAR: Record<string, string> = { stole: "steal", stolen: "steal", found: "find", taken: "take", took: "take", came: "come", hidden: "hide", hid: "hide", broke: "break", broken: "break", lost: "lose", sent: "send", made: "make", shot: "shoot", hit: "hit" };
const stem = (w: string) => IRREGULAR[w] ?? w.replace(/ies$/, "y").replace(/(ing|ed|es|s)$/, "").replace(/e$/, "");
const tokens = (text: string) => text.toLowerCase().replace(/’/g, "'").match(/[\p{L}\p{N}]+(?:[.'-][\p{L}\p{N}]+)*/gu) ?? [];
const content = (text: string) => [...new Set(tokens(text).filter((w) => !STOP.has(w)).map(stem))];

/** Words that say what happened. A sentence that lacks the claim's own is about something else. */
const EVENT = /^(attack|explosion|explode|bomb|fire|breach|leak|theft|ransomware|outage|hack|arrest|death)\w*$/;
const actions = (claim: string) => [...new Set(tokens(claim).filter((w) => !STOP.has(w) && (IRREGULAR[w] || /ed$/.test(w) || EVENT.test(w))).map(stem))];

const IDIOM = /\b(not only|not necessarily|no further|no change|no doubt)\b/gi;
const BEFORE = /\b(not|no|never|without|den(?:y|ied|ies|ying)|absence of|false|untrue|cannot)\b|n't\b/i;
const AFTER = /\b(?:is|was|were|are)\s+(?:\w+\s+)?(?:false|untrue|fake|a hoax|unfounded|wrong)\b/i;
const FALSE_STORY = /\b(false alarm|faulty alarm|hoax|debunked|no truth)\b/i;
const UNSURE = /\b(may|might|could|possibly|whether|if|unconfirmed|investigating|alleged(?:ly)?|rumou?rs?)\b/i;
const SPLIT = /\b(?:but|however|although|though|yet|except|which)\b|;/i;

function readPart(claim: string, part: string): { stance: Reading["stance"]; score: number } {
  const wanted = content(claim);
  const text = part.replace(IDIOM, "");
  const words = tokens(text).map(stem);
  const hit = wanted.filter((w) => words.includes(w));
  const score = hit.length / (wanted.length || 1);
  if (score < 0.5 || hit.length < 2) return { stance: "unrelated", score: 0 };
  if (FALSE_STORY.test(text)) return { stance: "contradicts", score };
  const needed = actions(claim);
  if (needed.length && !needed.some((w) => words.includes(w))) return { stance: "unclear", score: score / 2 };
  // A denial covers everything after it, so "not accessed or stolen" denies both.
  const last = Math.max(...hit.map((w) => words.lastIndexOf(w)));
  const denied = BEFORE.test(tokens(text).slice(0, last + 1).join(" ")) || AFTER.test(text);
  if (!denied && UNSURE.test(text)) return { stance: "unclear", score };
  return { stance: denied === BEFORE.test(claim) ? "supports" : "contradicts", score };
}

/** The sentence that says most about the claim decides, not the first one. */
export function readText(claim: string, text: string): Reading {
  let best: Reading & { score: number } = { stance: "unrelated", quote: "", score: 0 };
  for (const quote of sentences(text))
    for (const part of quote.split(SPLIT)) {
      const read = readPart(claim, part);
      if (read.score > best.score) best = { ...read, quote };
    }
  return { stance: best.stance, quote: best.quote };
}
