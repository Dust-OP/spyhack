import { routeCase, type AiVerdict, type Route } from "./route.ts";
import saved from "../data/second-test.json" with { type: "json" };

// 294 recorded cases, each read by our rules and by an AI. The answers are saved, and the
// sorting below is done by the same function as in the app.

export type TestCase = { id: number; name: string; attack: boolean; rules: boolean; verdict: AiVerdict; quoteIsReal: boolean; reason: string };

export const model = saved.model;
export const cases: TestCase[] = saved.cases.map(([name, attack, rules, verdict, quoteIsReal, reason], id) => ({
  id, name: String(name), attack: !!attack, rules: !!rules, verdict: verdict as AiVerdict, quoteIsReal: !!quoteIsReal, reason: String(reason),
}));

const accuses = (c: TestCase) => c.verdict === "attack" && c.quoteIsReal;

/** Four ways to use AI in triage, on the same cases. Only the last one treats "cannot tell" as a result. */
export const DESIGNS = [
  { id: "rules", name: "Rules only", what: "No AI. Fixed rules look for known attack methods.", route: (c: TestCase): Route => routeCase(c.rules) },
  { id: "ai", name: "AI alone", what: "The AI decides by itself. Anything it does not call an attack is dropped.", route: (c: TestCase): Route => (accuses(c) ? "now" : "low") },
  { id: "both", name: "Rules and AI", what: "Either one can raise a case. An unsure AI is ignored.", route: (c: TestCase): Route => (c.rules || accuses(c) ? "now" : "low") },
  { id: "ours", name: "Our design", what: "Either one can raise a case. An unsure AI means a person checks.", route: (c: TestCase): Route => routeCase(c.rules, c) },
] as const;
export type Design = (typeof DESIGNS)[number];

/** How many attacks, and how many normal cases, end up in front of a person. */
export function reached(route: (c: TestCase) => Route) {
  const count = (attack: boolean) => cases.filter((c) => c.attack === attack && route(c) !== "low").length;
  return { attacks: count(true), normal: count(false), ofAttacks: cases.filter((c) => c.attack).length, ofNormal: cases.filter((c) => !c.attack).length };
}
