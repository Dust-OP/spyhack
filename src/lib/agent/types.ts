import type { Credibility, Reliability, Report } from "../case.ts";
import type { Stance, Verdict } from "../verify.ts";

/** Runs one SQL statement. Neon in the app, PGlite in tests and on a laptop. */
export type Sql = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

/** The three challenges share everything except where they start and what they suggest. */
export const CHALLENGES = {
  respond: { title: "Respond to an attack", track: "From Manchester with Love", hint: "Is FILE-01 under attack, and what is safe to do about it?" },
  verify: { title: "Check if something is true", track: "No Time to Lie", hint: "A ransomware attack shut down a UK hospital this month" },
  intel: { title: "Watch a topic", track: "Intelligence Evolved", hint: "Which software weaknesses are ransomware groups using now?" },
} as const;
export type Challenge = keyof typeof CHALLENGES;

export type AgentStatus = "active" | "paused" | "stopped";
export type Agent = {
  id: string; owner: string; name: string; objective: string; challenge: Challenge; status: AgentStatus;
  every_minutes: number; ai: string; feeds: string[]; log: string; sample: boolean; briefing: string;
  created_at: string; next_run_at: string; lease_until: string | null;
};
export type Run = { id: string; cause: "schedule" | "person"; status: "running" | "done" | "failed" | "ended"; step: string; ai: string; queries: string[]; summary: string; started_at: string; finished_at: string | null };
export type Source = { key: string; title: string; reliability: Reliability; why: string; found_by: string; first_seen: string; last_checked: string; problem: string | null };
export type EvidenceRow = { n: number; run_id: string | null; source: string; title: string; body: string; url: string | null; published: string | null; reliability: Reliability; credibility: Credibility; repeats: number | null; added_at: string };
export type Origin = "person" | "engine" | "explanation" | "ai";
export type Hypothesis = { n: number; key: string; statement: string; origin: Origin; verdict: Verdict; support: number; against: number; note: string; updated_at: string };
export type ReadingRow = { hypothesis: number; evidence: number; stance: Stance; quote: string; reason: string; read_by: "rules" | "ai" };
export type Solution = { n: number; key: string; title: string; effect: string; hypothesis: number | null; needs_true: boolean; sensitive: boolean; state: "ready" | "held" | "withdrawn"; why: string; decision: "approved" | "rejected" | null; decided_at: string | null };
export type Change = { id: number; run_id: string | null; kind: string; item: string; what: string; why: string; at: string };

export const asReport = (e: EvidenceRow): Report => ({ id: `S${e.n}`, title: e.title, text: e.body, reliability: e.reliability, credibility: e.credibility, url: e.url ?? undefined, published: e.published ?? undefined, repeats: e.repeats ? `S${e.repeats}` : undefined });
