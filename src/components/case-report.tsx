"use client";

import { useState } from "react";
import { buildBrief } from "@/lib/brief";
import { caseName } from "@/lib/case";
import { ENTITY_TYPES } from "@/lib/entities";
import { readIntel, type Incident } from "@/lib/detect";
import { compareExplanations, type Changes } from "@/lib/explain";
import type { Finding } from "@/lib/findings";
import { answerFor, defaultQuestion, planFor } from "@/lib/plan";
import { buildReport } from "@/lib/report";
import { toStix } from "@/lib/stix";
import { useCase } from "@/lib/use-case";
import { useReports } from "@/lib/use-reports";
import type { Corrections } from "@/lib/verify";
import { button, Panel, primary } from "./ui";

function download(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

type Props = { checkReports: boolean; corrections: Corrections; incident: Incident; question?: string; extra: string[]; changes?: Changes; findings?: Finding[]; decided?: Record<string, "approved" | "rejected"> };

export function CaseReport({ checkReports, corrections, incident, question, extra, changes, findings, decided }: Props) {
  const { reports } = useReports();
  const name = caseName(useCase().log, reports);
  const file = name.toLowerCase().replace(/\W+/g, "-");
  const [skipWeak, setSkipWeak] = useState(false);
  const [short, setShort] = useState(false);
  const [copied, setCopied] = useState("");
  const used = skipWeak ? reports.filter((r) => "ABC".includes(r.reliability)) : reports;
  // Read the claims again from the sources this report uses, so it never cites one it leaves out.
  const intel = readIntel(used, corrections).filter((m) => incident.ips.includes(m.ip));
  const needs = planFor({ ...incident, intel }, used, extra, corrections);
  const compared = compareExplanations({ ...incident, intel }, used, checkReports, changes);
  const plan = { question: question ?? defaultQuestion(incident), answer: answerFor(incident, needs, !!compared.best), needs, compared, findings: findings?.filter((f) => f.kind === "log" || used.some((r) => r.id === f.report)) };
  const { markdown: full, entities, links, checks, citations } = buildReport(name, used, ENTITY_TYPES, checkReports, corrections, plan);

  const markdown = short ? buildBrief(name, { ...incident, intel }, plan, decided) : full;

  async function copy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
    } catch {
      setCopied("failed");
    }
  }

  return (
    <Panel
      title="Draft report"
      side={
        <div className="flex flex-wrap gap-2">
          <button className={button} onClick={() => copy("report", markdown)}>{copied === "report" ? "Copied" : "Copy"}</button>
          <button className={primary} onClick={() => download(`${file}-${short ? "summary" : "report"}.md`, "text/markdown", markdown)}>Download report</button>
        </div>
      }
    >
      <div className="mb-3 flex flex-wrap gap-2">
        <button className={`${button} ${short ? "" : "border-accent"}`} aria-pressed={!short} onClick={() => setShort(false)}>Full report</button>
        <button className={`${button} ${short ? "border-accent" : ""}`} aria-pressed={short} onClick={() => setShort(true)}>One page for managers</button>
      </div>
      {!short && (
        <div className="mb-3 text-sm">
          <p className={citations.unsourced.length || citations.missing.length ? "text-warning" : "text-accent"}>
            {citations.sourced} of {citations.total} statements name a source. {citations.workedOut} {citations.workedOut === 1 ? "is" : "are"} marked as worked out by the app. {citations.unsourced.length} {citations.unsourced.length === 1 ? "has" : "have"} neither.
          </p>
          {citations.missing.length > 0 && <p className="mt-1 text-warning">These sources are named but not in the list: {citations.missing.join(", ")}.</p>}
          {citations.unsourced.length > 0 && <ul className="mt-1 list-disc pl-5 text-muted">{citations.unsourced.map((u) => <li key={u}>{u}</li>)}</ul>}
        </div>
      )}
      <label className="mb-3 flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-accent" checked={skipWeak} onChange={() => setSkipWeak(!skipWeak)} />
        Leave out sources graded D to F
      </label>
      {copied === "failed" && <p className="mb-2 text-sm text-warning">The browser blocked copying. Use a download instead.</p>}
      <pre className="max-h-[420px] overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap">{markdown}</pre>
      <details className="mt-4 border-t border-border pt-3 text-sm">
        <summary className="cursor-pointer text-muted hover:text-foreground">Share with other tools</summary>
        <p className="mt-2 text-muted">STIX is the standard format for sharing threat information. Only addresses that passed the check are marked as hostile in it.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className={button} onClick={() => download(`${file}.json`, "application/json", JSON.stringify({ case: name, sources: used, entities, links, claims: checks.map((c) => ({ claim: c.claim, verdict: c.verdict })) }, null, 2))}>Download data</button>
          <button className={button} onClick={() => download(`${file}.stix.json`, "application/stix+json", JSON.stringify(toStix({ name, reports: used, entities, links, checks: checkReports ? checks : [], incident, now: new Date() }), null, 2))}>Download STIX</button>
        </div>
      </details>
      <details className="mt-3 border-t border-border pt-3 text-sm">
        <summary className="cursor-pointer text-muted hover:text-foreground">Copy sources into Newrali</summary>
        <p className="mt-2 text-muted">In Newrali, choose Add source, then paste each one. There is no automatic link yet.</p>
        <ul className="mt-3 divide-y divide-border">
          {used.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2">
              <span><span className="font-mono text-accent">{r.id}</span> {r.title} <span className="font-mono text-muted">{r.reliability}{r.credibility}</span></span>
              <button className={button} onClick={() => copy(r.id, `${r.title}\n\n${r.text}\n\nReliability: ${r.reliability}\nCredibility: ${r.credibility}${r.repeats ? `\nRepeats: ${r.repeats}` : ""}`)}>
                {copied === r.id ? "Copied" : "Copy"}
              </button>
            </li>
          ))}
        </ul>
      </details>
    </Panel>
  );
}
