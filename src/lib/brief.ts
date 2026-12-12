import type { Incident } from "./detect.ts";
import type { Comparison } from "./explain.ts";
import type { Need } from "./plan.ts";

/** One page for a manager: the answer first, then what to decide. It only repeats the full report. */
export function buildBrief(caseName: string, incident: Incident, plan: { question: string; answer: string; needs: Need[]; compared: Comparison }, decided: Record<string, "approved" | "rejected"> = {}): string {
  const open = plan.needs.filter((n) => n.status !== "Answered").slice(0, 3);
  const worst = [...incident.alerts].sort((a, b) => b.severity - a.severity).slice(0, 3).sort((a, b) => a.events[0].time - b.events[0].time);
  const time = (t: number) => new Date(t).toISOString().slice(0, 16).replace("T", " ");
  const out = [`# ${caseName}: one-page summary`, "", `**${plan.question}**`, "", plan.answer, "", `Best explanation: ${plan.compared.summary}`, "", `Priority: ${incident.score} of 100. ${incident.handling}.`];
  out.push("", "## What happened", "");
  for (const a of worst) out.push(`- ${time(a.events[0].time)} UTC: ${a.title}. ${a.why} [logs]`);
  if (open.length) {
    out.push("", "## What we do not know yet", "");
    for (const n of open) out.push(`- **${n.question}** ${n.found}${n.next ? ` Next: ${n.next}` : ""}`);
  }
  out.push("", "## Decisions", "");
  if (!incident.actions.length) out.push("No action is suggested.");
  for (const a of incident.actions) out.push(`- **${a.title}:** ${a.held ? `on hold. ${a.held}` : `${decided[a.id] ?? "waiting for a decision"}. ${a.effect}`}`);
  return out.join("\n");
}
