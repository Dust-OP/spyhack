import type { Report } from "./case.ts";
import { findEntities, sentences, toneOf } from "./entities.ts";
import { linkCopies } from "./origin.ts";
import { readText } from "./stance.ts";

export type Stance = "supports" | "contradicts" | "unclear" | "unrelated";
export type Verdict = "Supported" | "Contradicted" | "Disputed" | "Not enough evidence";

export type Evidence = {
  report: Report;
  stance: Stance;
  quote: string;
  weight: number;
  /** False when a stronger report with the same origin already counts. */
  counted: boolean;
};

/** A person's corrected readings, by claim and then report id. */
export type Corrections = Record<string, Record<string, Stance>>;

export type Check = {
  claim: string;
  verdict: Verdict;
  support: number;
  against: number;
  evidence: Evidence[];
  independent: number;
  /** Set when one side is ahead but its sources are too weak to decide on. */
  held?: string;
};

const RELIABILITY_WEIGHT = { A: 1, B: 0.8, C: 0.6, D: 0.4, E: 0.2, F: 0.1 };
const CREDIBILITY_WEIGHT = { 1: 1, 2: 0.8, 3: 0.6, 4: 0.4, 5: 0.2, 6: 0.1 };
const MINIMUM_EVIDENCE = 0.3;

export function reportWeight(r: Report) {
  return RELIABILITY_WEIGHT[r.reliability] * CREDIBILITY_WEIGHT[r.credibility];
}

function readStance(claim: string, report: Report): { stance: Stance; quote: string } {
  // Addresses are the most specific thing a claim can name, so match on them first.
  const addresses = findEntities(claim).filter((e) => e.type === "address").map((e) => e.name);
  if (!addresses.length) return readText(claim, report.text);

  const relevant = sentences(report.text).filter((s) => findEntities(s).some((e) => addresses.includes(e.name)));
  if (!relevant.length) return { stance: "unrelated", quote: "" };
  const claimTone = toneOf(claim);
  const decisive = relevant.find((s) => toneOf(s) !== "neutral");
  if (!decisive || claimTone === "neutral") return { stance: "unclear", quote: relevant[0] };
  return { stance: toneOf(decisive) === claimTone ? "supports" : "contradicts", quote: decisive };
}

export function checkClaim(
  claim: string,
  given: Report[],
  overrides: Record<string, Stance> = {},
): Check {
  const reports = linkCopies(given);
  const evidence: Evidence[] = reports.map((report) => {
    const read = readStance(claim, report);
    return { report, quote: read.quote, stance: overrides[report.id] ?? read.stance, weight: reportWeight(report), counted: false };
  });

  const origin = (r: Report): string => {
    const seen = new Set([r.id]);
    let current = r;
    while (current.repeats && !seen.has(current.repeats)) {
      seen.add(current.repeats);
      const next = reports.find((x) => x.id === current.repeats);
      if (!next) return current.repeats;
      current = next;
    }
    return current.id;
  };

  // Reports that repeat each other count once, at the weight of the original. A
  // repeat is not new evidence, however good the outlet that carried it.
  const usable = evidence.filter((e) => e.stance === "supports" || e.stance === "contradicts");
  const groups = new Map<string, Evidence>();
  for (const e of usable) {
    const key = `${origin(e.report)}|${e.stance}`;
    const best = groups.get(key);
    if (!best || e.report.id === origin(e.report)) groups.set(key, e);
  }
  for (const e of groups.values()) e.counted = true;

  const total = (stance: Stance) =>
    [...groups.values()].filter((e) => e.stance === stance).reduce((sum, e) => sum + e.weight, 0);
  const support = total("supports");
  const against = total("contradicts");
  const share = support / (support + against || 1);

  let verdict: Verdict = "Disputed";
  if (support + against < MINIMUM_EVIDENCE) verdict = "Not enough evidence";
  else if (share >= 0.75) verdict = "Supported";
  else if (share <= 0.25) verdict = "Contradicted";

  // One source is enough to decide only if it is usually reliable (A or B).
  let held: string | undefined;
  if (verdict === "Supported" || verdict === "Contradicted") {
    const side = [...groups.values()].filter((e) => e.stance === (verdict === "Supported" ? "supports" : "contradicts"));
    if (side.length < 2 && !side.some((e) => "AB".includes(e.report.reliability))) {
      held = `Only ${side[0].report.id} ${verdict === "Supported" ? "supports" : "contradicts"} this, and it is graded ${side[0].report.reliability}. It needs a second independent source, or one graded A or B.`;
      verdict = "Not enough evidence";
    }
  }

  return { claim, verdict, support, against, evidence, independent: groups.size, held };
}
