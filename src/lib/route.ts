// Who looks at a case, once the rules and the AI have both read it. The same function runs
// in the app and in both tests, so the results describe what the app really does.
//
// The AI can send a case up, but never down: "harmless" closes nothing, and "cannot tell"
// counts as a reason to ask a person. Chosen on the first test, then fixed before the second.

export type AiVerdict = "attack" | "harmless" | "cannot_tell";
export type Route = "now" | "check" | "low";

export const ROUTE: Record<Route, string> = {
  now: "A person looks now",
  check: "A person checks",
  low: "Low priority, stays open",
};

/** `quoteIsReal` means at least one quote from the AI is on the log line it names. */
export function routeCase(rulesFired: boolean, ai?: { verdict: AiVerdict; quoteIsReal: boolean }): Route {
  if (rulesFired || (ai?.verdict === "attack" && ai.quoteIsReal)) return "now";
  // An unsure AI, or an accusation it cannot back up, is not a result. Ask a person.
  if (ai && ai.verdict !== "harmless") return "check";
  return "low";
}
