import type { AiRaised, LogEvent } from "./detect.ts";
import { checkFindings } from "./findings.ts";

// Turns one AI answer about unflagged log lines into what the app does next, with nobody in
// between. It follows routeCase(): the AI can raise a case, and "harmless" closes nothing.

/** Lines read in one go. The same limit as in our tests. */
export const READ_AT_ONCE = 60;

export type Outcome = { raise?: AiRaised; note: string };
type Line = Pick<LogEvent, "line" | "raw">;

export function decide(answer: string, lines: Line[]): Outcome {
  const { checked } = checkFindings(answer, [], lines as LogEvent[]);
  const reading = checked.find((c) => c.finding.kind === "log");
  const finding = reading?.finding.kind === "log" ? reading.finding : undefined;
  const all = lines.map((l) => l.raw);
  const read = `Read ${lines.length} ${lines.length === 1 ? "line" : "lines"}.`;

  if (finding && !reading?.rejected && finding.verdict === "harmless") return { note: `${read} It found nothing wrong. The lines stay in the log, and nothing was closed.` };
  const quoted = finding?.evidence.filter((e) => lines.some((l) => l.line === e.line && l.raw.includes(e.quote))) ?? [];
  const picked = lines.filter((l) => quoted.some((e) => e.line === l.line)).map((l) => l.raw);
  if (finding && !reading?.rejected) {
    if (finding.verdict === "attack" && picked.length) return { raise: { verdict: "attack", reason: finding.reason, lines: picked }, note: `${read} It found a possible attack, and its quote is real. It raised a case for a person.` };
    if (finding.verdict === "cannot_tell") return { raise: { verdict: "cannot_tell", reason: finding.reason, lines: picked.length ? picked : all }, note: `${read} It could not tell if they are harmless, so it asked a person to check.` };
  }
  // An answer without proof is not a result, so a person reads the lines instead.
  return { raise: { verdict: "cannot_tell", reason: "The AI's answer had no real proof, so it was not used.", lines: all }, note: `${read} Its answer had no real proof, so a person was asked to check.` };
}
