"use client";

import { useState } from "react";
import { sampleClaims } from "@/lib/case";
import { useReports } from "@/lib/use-reports";
import { checkClaim, type Stance } from "@/lib/verify";
import { ReportEditor } from "./report-editor";
import { button, field, Panel, VerdictTag } from "./ui";

const STANCE: Record<Stance, string> = {
  supports: "Supports",
  contradicts: "Contradicts",
  unclear: "Mentions it, unclear",
  unrelated: "Says nothing about it",
};
const ORDER: Stance[] = ["contradicts", "supports", "unclear", "unrelated"];

export function VerifyTool() {
  const { reports } = useReports();
  const [claim, setClaim] = useState(sampleClaims[0]);
  const [overrides, setOverrides] = useState<Record<string, Stance>>({});
  const check = checkClaim(claim, reports, overrides);
  const choose = (next: string) => {
    setClaim(next);
    setOverrides({});
  };
  const evidence = [...check.evidence].sort((a, b) => ORDER.indexOf(a.stance) - ORDER.indexOf(b.stance));
  const total = check.support + check.against;

  return (
    <div className="grid gap-5 items-start lg:grid-cols-[1fr_380px]">
      <div className="space-y-5">
        <Panel title="Claim to check">
          <input aria-label="Claim" className={`${field} w-full text-base`} value={claim} onChange={(e) => choose(e.target.value)} />
          <div className="mt-3 flex flex-wrap gap-2">
            {sampleClaims.map((c) => (
              <button key={c} className={`${button} ${c === claim ? "border-accent" : ""}`} onClick={() => choose(c)}>{c}</button>
            ))}
          </div>
        </Panel>

        <Panel title="Result" side={<VerdictTag verdict={check.verdict} />}>
          {total > 0 ? (
            <>
              <div className="flex h-3 overflow-hidden rounded bg-background" role="img" aria-label={`Evidence for ${check.support.toFixed(2)}, against ${check.against.toFixed(2)}`}>
                <div className="bg-accent" style={{ width: `${(check.support / total) * 100}%` }} />
                <div className="bg-critical" style={{ width: `${(check.against / total) * 100}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span>For: <span className="font-mono">{check.support.toFixed(2)}</span></span>
                <span>Against: <span className="font-mono">{check.against.toFixed(2)}</span></span>
              </div>
            </>
          ) : (
            <p className="text-muted">No report here supports or contradicts this claim. That does not make it false.</p>
          )}
          <p className="mt-3 text-sm text-muted">
            Independent sources counted: {check.independent}. Each counts by its grade, and repeated reports count once.
          </p>
        </Panel>

        <Panel title="Evidence">
          <ul className="divide-y divide-border">
            {evidence.map((e) => (
              <li key={e.report.id} className="grid gap-3 py-3 first:pt-0 last:pb-0 sm:grid-cols-[1fr_200px]">
                <div>
                  <p className="text-sm">
                    <span className="font-mono text-accent">{e.report.id}</span> {e.report.title}{" "}
                    <span className="font-mono text-muted">{e.report.reliability}{e.report.credibility}</span>
                  </p>
                  {e.quote && <p className="mt-1 text-sm text-muted">“{e.quote}”</p>}
                  {e.report.repeats && <p className="mt-1 text-sm text-warning">Repeats {e.report.repeats}{e.counted ? "" : ", so it adds no weight"}.</p>}
                </div>
                <label className="text-xs text-muted">
                  {overrides[e.report.id] ? "Your reading" : "Suggested reading"}
                  <select
                    className={`${field} mt-1 w-full text-foreground`}
                    value={e.stance}
                    onChange={(ev) => setOverrides({ ...overrides, [e.report.id]: ev.target.value as Stance })}
                  >
                    {ORDER.map((s) => <option key={s} value={s}>{STANCE[s]}</option>)}
                  </select>
                </label>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <ReportEditor />
    </div>
  );
}
