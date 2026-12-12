"use client";

import { useState } from "react";
import { CASE_NAME } from "@/lib/case";
import { ENTITY_TYPES, type EntityType } from "@/lib/entities";
import { buildReport } from "@/lib/report";
import { useReports } from "@/lib/use-reports";
import { IntelGraph } from "./intel-graph";
import { ReportEditor } from "./report-editor";
import { button, Panel, primary, VerdictTag } from "./ui";

function download(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const PLURAL: Record<EntityType, string> = {
  address: "Addresses", host: "Hosts", account: "Accounts", organisation: "Organisations", domain: "Domains", vulnerability: "Vulnerabilities",
};

export function IntelTool() {
  const { reports } = useReports();
  const [types, setTypes] = useState<EntityType[]>([...ENTITY_TYPES]);
  const [check, setCheck] = useState(true);
  const [skipWeak, setSkipWeak] = useState(false);
  const [copied, setCopied] = useState("");
  const used = skipWeak ? reports.filter((r) => "ABC".includes(r.reliability)) : reports;
  const { markdown, entities, links, checks } = buildReport(CASE_NAME, used, types, check);

  async function copy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
    } catch {
      setCopied("failed");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
      <div className="space-y-5">
        <Panel title="Workflow">
          <fieldset>
            <legend className="text-sm text-muted">Look for</legend>
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-sm">
              {ENTITY_TYPES.map((t) => (
                <label key={t} className="flex items-center gap-2">
                  <input type="checkbox" className="accent-accent" checked={types.includes(t)} onChange={() => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t])} />
                  {PLURAL[t]}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-accent" checked={check} onChange={() => setCheck(!check)} />
              Check claims before reporting them
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-accent" checked={skipWeak} onChange={() => setSkipWeak(!skipWeak)} />
              Leave out sources graded D to F
            </label>
          </div>
        </Panel>
        <ReportEditor />
      </div>

      <div className="min-w-0 space-y-5">
        <Panel title="Links between people, systems and organisations">
          {entities.length ? <IntelGraph entities={entities} links={links} /> : <p className="text-muted">Nothing found. Add report text or turn on more types.</p>}
        </Panel>

        {check && checks.length > 0 && (
          <Panel title="Claims found in the reports">
            <ul className="space-y-2">
              {checks.map((c) => (
                <li key={c.claim} className="flex flex-wrap items-center justify-between gap-2">
                  <span>{c.claim}</span>
                  <VerdictTag verdict={c.verdict} />
                </li>
              ))}
            </ul>
          </Panel>
        )}

        <Panel
          title="Draft report"
          side={
            <div className="flex flex-wrap gap-2">
              <button className={button} onClick={() => copy("report", markdown)}>{copied === "report" ? "Copied" : "Copy"}</button>
              <button className={button} onClick={() => download("northgate-case.json", "application/json", JSON.stringify({ case: CASE_NAME, sources: used, entities, links, claims: checks.map((c) => ({ claim: c.claim, verdict: c.verdict })) }, null, 2))}>Download data</button>
              <button className={primary} onClick={() => download("northgate-report.md", "text/markdown", markdown)}>Download report</button>
            </div>
          }
        >
          {copied === "failed" && <p className="mb-2 text-sm text-warning">The browser blocked copying. Use a download instead.</p>}
          <pre className="max-h-[420px] overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap">{markdown}</pre>
        </Panel>

        <Panel title="Copy sources into Newrali">
          <p className="text-sm text-muted">In Newrali, choose Add source, then paste each one. There is no automatic link yet.</p>
          <ul className="mt-3 divide-y divide-border">
            {used.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span><span className="font-mono text-accent">{r.id}</span> {r.title} <span className="font-mono text-muted">{r.reliability}{r.credibility}</span></span>
                <button className={button} onClick={() => copy(r.id, `${r.title}\n\n${r.text}\n\nReliability: ${r.reliability}\nCredibility: ${r.credibility}${r.repeats ? `\nRepeats: ${r.repeats}` : ""}`)}>
                  {copied === r.id ? "Copied" : "Copy"}
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
