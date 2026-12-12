import type { Report } from "../case.ts";
import { WORKED_OUT } from "../citations.ts";
import type { Incident } from "../detect.ts";
import { answerFor, planFor } from "../plan.ts";
import type { Agent, Hypothesis, ReadingRow, Solution } from "./types.ts";

/** A short report on what the agent thinks now. Every line names its sources or says the app worked it out. */
export function buildBriefing(agent: Pick<Agent, "name" | "objective">, hypotheses: Hypothesis[], solutions: Solution[], reports: Report[], readings: ReadingRow[], top?: Incident): string {
  const ids = new Set(reports.map((r) => r.id));
  const cite = (h: Hypothesis) => {
    const used = readings.filter((r) => r.hypothesis === h.n && (r.stance === "supports" || r.stance === "contradicts") && ids.has(`S${r.evidence}`)).map((r) => `S${r.evidence}`);
    return used.length ? `[${used.join(", ")}]` : WORKED_OUT;
  };
  const out = [`# ${agent.name}`, "", "## Question", "", agent.objective, ""];
  if (top) out.push("## Answer so far", "", `${answerFor(top, planFor(top, reports))} ${WORKED_OUT}`, "");
  for (const [title, verdicts] of [["Supported", ["Supported"]], ["Contradicted", ["Contradicted"]], ["Not settled", ["Disputed", "Not enough evidence"]]] as const) {
    const list = hypotheses.filter((h) => (verdicts as readonly string[]).includes(h.verdict));
    if (list.length) out.push(`## ${title}`, "", ...list.map((h) => `- H${h.n}: ${h.statement}. ${h.note} ${cite(h)}`), "");
  }
  const steps = solutions.filter((s) => s.state !== "withdrawn");
  if (steps.length) out.push("## Possible steps", "", ...steps.map((s) => `- ${s.title}: ${s.state === "held" ? `on hold. ${s.why}` : (s.decision ?? "waiting for a person")} ${WORKED_OUT}`), "");
  out.push("## Sources", "", ...reports.map((r) => `- ${r.id}: ${r.title}, graded ${r.reliability}${r.credibility}${r.url ? `, ${r.url}` : ""}`));
  return out.join("\n");
}
