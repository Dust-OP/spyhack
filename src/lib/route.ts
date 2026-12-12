// Who looks at a case, once the rules and the AI have both read it. The same function runs
// in the app and in both tests, so the results describe what the app really does.
//
// The AI can send a case up, but never down: "harmless" closes nothing, and "cannot tell"
// counts as a reason to ask a person. Chosen on the first test, then fixed before the second.

import type { Incident } from "./detect.ts";
import type { Finding } from "./findings.ts";

export type AiVerdict = "attack" | "harmless" | "cannot_tell";
export type Route = "now" | "check" | "low";

/** The names the app uses for the three piles, and the priority each one starts at. */
export const ROUTE: Record<Route, Incident["handling"]> = { now: "Needs a person now", check: "Analyst review", low: "Keep on record" };
export const STARTS_AT: Record<Route, number> = { now: 70, check: 35, low: 0 };
export const handlingFor = (score: number) => ROUTE[score >= STARTS_AT.now ? "now" : score >= STARTS_AT.check ? "check" : "low"];

/** The points an AI reading adds, so that a case it sends up shows why. Never negative. */
export function aiFactor(score: number, verdict: AiVerdict, quoteIsReal: boolean) {
  const points = STARTS_AT[routeCase(false, { verdict, quoteIsReal })] - score;
  return points > 0 ? [{ label: verdict === "attack" ? "An AI read this as an attack, with a real quote" : "An AI could not tell, so a person should check", points }] : [];
}

/** `quoteIsReal` means at least one quote from the AI is on the log line it names. */
export function routeCase(rulesFired: boolean, ai?: { verdict: AiVerdict; quoteIsReal: boolean }): Route {
  if (rulesFired || (ai?.verdict === "attack" && ai.quoteIsReal)) return "now";
  // An unsure AI, or an accusation it cannot back up, is not a result. Ask a person.
  if (ai && ai.verdict !== "harmless") return "check";
  return "low";
}

/** The incident after a person approves what the AI said about its log. It can only move up. */
export function withAi(incident: Incident, approved: Finding[] = []): Incident {
  let { score, factors } = incident;
  for (const f of approved) {
    if (f.kind !== "log") continue;
    // checkFindings() has already rejected a verdict whose quotes are not in the log.
    const added = aiFactor(score, f.verdict, f.evidence.length > 0);
    factors = [...factors, ...added];
    score += added.reduce((sum, x) => sum + x.points, 0);
  }
  return score === incident.score ? incident : { ...incident, score, factors, handling: handlingFor(score) };
}
