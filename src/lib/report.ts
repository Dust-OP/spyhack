import type { Report } from "./case.ts";
import { extractGraph, type EntityType } from "./entities.ts";
import { checkClaim, type Check, type Corrections } from "./verify.ts";
import { readIntel } from "./detect.ts";
import { checkCitations, WORKED_OUT } from "./citations.ts";
import { methodsFor } from "./disarm.ts";
import { linkCopies } from "./origin.ts";
import type { Comparison } from "./explain.ts";
import type { Finding } from "./findings.ts";
import { momentsIn } from "./times.ts";
import type { Need } from "./plan.ts";

export function buildReport(caseName: string, reports: Report[], types: readonly EntityType[], check = true, corrections: Corrections = {}, plan?: { question: string; answer: string; needs: Need[]; compared: Comparison; findings?: Finding[] }) {
  const { entities, links } = extractGraph(reports, types);
  const checks: Check[] = readIntel(reports, corrections).map((m) => checkClaim(m.claim, reports, corrections[m.claim]));
  const cite = (c: Check, stance: string) => c.evidence.filter((e) => e.stance === stance).map((e) => e.report.id).join(", ");

  const out = [`# ${caseName}`, ""];
  if (plan) {
    out.push("## Question", "", plan.question, "", "## Answer", "", `${plan.answer} ${WORKED_OUT}`, "", "## What we know and do not know", "");
    for (const n of plan.needs) out.push(`- **${n.question}** ${n.status}. ${n.found}${n.from.length ? ` [${n.from.join(", ")}]` : ` ${WORKED_OUT}`}${n.next ? ` Next: ${n.next}` : ""}`);
    const { summary, ranked, clues, dependsOn } = plan.compared;
    out.push("", "## Possible explanations", "", `${summary} ${WORKED_OUT}`, "");
    for (const e of ranked) {
      const against = clues.filter((c) => c.ratings[e.id] === "against");
      out.push(`- **${e.title}:** ${against.length ? `${against.length} piece${against.length === 1 ? "" : "s"} of evidence against it [${[...new Set(against.flatMap((c) => c.from))].join(", ")}]` : `nothing against it ${WORKED_OUT}`}.${e.open && ranked[1].open ? ` To test it: ${e.test}` : ""}`);
    }
    if (dependsOn.length) out.push("", `This result would change if any of these turned out to be wrong: ${dependsOn.map((c) => `${c.text} [${c.from.join(", ")}]`).join(" ")}`);
    const changed = clues.filter((c) => c.changed.length).length;
    if (changed) out.push("", `A person changed the ratings for ${changed} piece${changed === 1 ? "" : "s"} of evidence. ${WORKED_OUT}`);
    out.push("");
  }
  if (plan?.findings?.length) {
    out.push("## AI findings approved by a person", "", `Each quote was checked against its source. ${WORKED_OUT}`, "");
    for (const f of plan.findings)
      out.push(f.kind === "claim"
        ? `- ${f.report} ${f.stance} “${f.claim}”. ${f.reason} Quote: “${f.quote}” [${f.report}]`
        : `- The log shows ${f.verdict === "attack" ? "an attack" : f.verdict === "harmless" ? "harmless activity" : "nothing the AI could decide on"}. ${f.reason} ${f.evidence.map((e) => `Line ${e.line}: “${e.quote}”`).join(" ")} [logs]`);
    out.push("");
  }
  out.push("## Findings", "");
  if (!checks.length) out.push(`No report names a hostile address. ${WORKED_OUT}`);
  for (const c of checks) {
    const against = cite(c, "contradicts");
    out.push(
      check
        ? `- **${c.verdict}:** ${c.claim}. For: ${cite(c, "supports") ? `[${cite(c, "supports")}]` : "none"}. Against: ${against ? `[${against}]` : "none"}.`
        : `- **Not checked:** ${c.claim}. Reported by [${cite(c, "supports")}].`,
    );
  }
  const methods = check ? checks.flatMap((c) => methodsFor(c).map((m) => ({ ...m, claim: c.claim }))) : [];
  if (methods.length) {
    out.push("", "## Possible disinformation methods", "", `Names come from the DISARM list. They describe what the reports do, not who did it or why. ${WORKED_OUT}`, "");
    for (const m of methods) out.push(`- **${m.name} (${m.id}):** “${m.claim}”. ${m.why} [${m.reports.join(", ")}]`);
  }
  const moments = momentsIn(reports);
  if (moments.length) {
    out.push("", "## Timeline from reports", "");
    for (const m of moments) out.push(`- ${m.when}: ${m.text} [${m.id}]`);
  }
  out.push("", "## People, systems and organisations", "");
  for (const e of entities) out.push(`- ${e.name} (${e.type}) [${e.reports.join(", ")}]`);
  const repeats = linkCopies(reports).filter((r) => r.repeats);
  if (repeats.length) {
    out.push("", "## Repeated reporting", "");
    for (const r of repeats) out.push(`- ${r.id} repeats ${r.repeats}, so they count as one source [${r.id}, ${r.repeats}].${r.shared ? ` ${Math.round(r.shared * 100)}% of the wording matches.` : ""}`);
  }
  out.push("", "## Sources", "", "| ID | Title | Grade | Text |", "|---|---|---|---|");
  for (const r of reports) out.push(`| ${r.id} | ${r.title} | ${r.reliability}${r.credibility} | ${r.text.replace(/\|/g, "/").replace(/\n/g, " ")} |`);
  const markdown = out.join("\n");
  return { markdown, entities, links, checks, citations: checkCitations(markdown, reports.map((r) => r.id)) };
}
