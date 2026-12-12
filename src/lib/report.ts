import type { Report } from "./case.ts";
import { extractGraph, type EntityType } from "./entities.ts";
import { checkClaim, type Check, type Corrections } from "./verify.ts";
import { readIntel } from "./detect.ts";
import { linkCopies } from "./origin.ts";
import type { Comparison } from "./explain.ts";
import type { Need } from "./plan.ts";

export function buildReport(caseName: string, reports: Report[], types: readonly EntityType[], check = true, corrections: Corrections = {}, plan?: { question: string; answer: string; needs: Need[]; compared: Comparison }) {
  const { entities, links } = extractGraph(reports, types);
  const checks: Check[] = readIntel(reports, corrections).map((m) => checkClaim(m.claim, reports, corrections[m.claim]));
  const cite = (c: Check, stance: string) => c.evidence.filter((e) => e.stance === stance).map((e) => e.report.id).join(", ");

  const out = [`# ${caseName}`, ""];
  if (plan) {
    out.push("## Question", "", plan.question, "", "## Answer", "", plan.answer, "", "## What we know and do not know", "");
    for (const n of plan.needs) out.push(`- **${n.question}** ${n.status}. ${n.found}${n.from.length ? ` [${n.from.join(", ")}]` : ""}${n.next ? ` Next: ${n.next}` : ""}`);
    const { summary, ranked, clues, dependsOn } = plan.compared;
    out.push("", "## Possible explanations", "", summary, "");
    for (const e of ranked) {
      const against = clues.filter((c) => c.ratings[e.id] === "against");
      out.push(`- **${e.title}:** ${against.length ? `${against.length} piece${against.length === 1 ? "" : "s"} of evidence against it [${[...new Set(against.flatMap((c) => c.from))].join(", ")}]` : "nothing against it"}.${e.open && ranked[1].open ? ` To test it: ${e.test}` : ""}`);
    }
    if (dependsOn.length) out.push("", `This result would change if any of these turned out to be wrong: ${dependsOn.map((c) => `${c.text} [${c.from.join(", ")}]`).join(" ")}`);
    const changed = clues.filter((c) => c.changed.length).length;
    if (changed) out.push("", `A person changed the ratings for ${changed} piece${changed === 1 ? "" : "s"} of evidence.`);
    out.push("");
  }
  out.push("## Findings", "");
  if (!checks.length) out.push("No report names a hostile address.");
  for (const c of checks) {
    const against = cite(c, "contradicts");
    out.push(
      check
        ? `- **${c.verdict}:** ${c.claim}. For: ${cite(c, "supports") || "none"}. Against: ${against || "none"}.`
        : `- **Not checked:** ${c.claim}. Reported by ${cite(c, "supports")}.`,
    );
  }
  const events = reports.flatMap((r) =>
    [...r.text.matchAll(/\bAt (\d{2}:\d{2}) ([^.]+(?:\.\d+[^.]*)*)/g)].map((m) => ({ time: m[1], text: m[2].trim(), id: r.id })),
  );
  if (events.length) {
    out.push("", "## Timeline", "");
    for (const e of events.sort((a, b) => a.time.localeCompare(b.time))) out.push(`- ${e.time}: ${e.text} [${e.id}]`);
  }
  out.push("", "## People, systems and organisations", "");
  for (const e of entities) out.push(`- ${e.name} (${e.type}) [${e.reports.join(", ")}]`);
  const repeats = linkCopies(reports).filter((r) => r.repeats);
  if (repeats.length) {
    out.push("", "## Repeated reporting", "");
    for (const r of repeats) out.push(`- ${r.id} repeats ${r.repeats}, so they count as one source.${r.shared ? ` ${Math.round(r.shared * 100)}% of the wording matches.` : ""}`);
  }
  out.push("", "## Sources", "", "| ID | Title | Grade | Text |", "|---|---|---|---|");
  for (const r of reports) out.push(`| ${r.id} | ${r.title} | ${r.reliability}${r.credibility} | ${r.text.replace(/\|/g, "/").replace(/\n/g, " ")} |`);
  return { markdown: out.join("\n"), entities, links, checks };
}
