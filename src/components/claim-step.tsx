"use client";

import { useState } from "react";
import { methodsFor } from "@/lib/disarm";
import { useReports } from "@/lib/use-reports";
import { checkClaim, type Corrections, type Stance } from "@/lib/verify";
import { button, field, link, Panel, VerdictTag } from "./ui";

const STANCE: Record<Stance, string> = {
  supports: "Supports",
  contradicts: "Contradicts",
  unclear: "Mentions it, unclear",
  unrelated: "Says nothing about it",
};
const ORDER: Stance[] = ["contradicts", "supports", "unclear", "unrelated"];

type Props = { claims: string[]; corrections: Corrections; onCorrect: (claim: string, reportId: string, stance: Stance) => void };

export function ClaimStep({ claims, corrections, onCorrect }: Props) {
  const { reports } = useReports();
  const [claim, setClaim] = useState(claims[0] ?? "");
  const overrides = corrections[claim] ?? {};
  const check = checkClaim(claim, reports, overrides);
  const evidence = [...check.evidence].sort((a, b) => ORDER.indexOf(a.stance) - ORDER.indexOf(b.stance));
  const methods = methodsFor(check);
  const total = check.support + check.against;

  return (
    <div className="space-y-5">
      <Panel title="Claim to check">
        <input aria-label="Claim" className={`${field} w-full text-base`} placeholder="Type a claim to check" value={claim} onChange={(e) => setClaim(e.target.value)} />
        <div className="mt-3 flex flex-wrap gap-2">
          {claims.map((c) => (
            <button key={c} className={`${button} ${c === claim ? "border-accent" : ""}`} onClick={() => setClaim(c)}>{c}</button>
          ))}
        </div>
      </Panel>

      {claim.trim() && (
        <>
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
            {check.held && <p className="mt-3 text-sm text-warning">{check.held}</p>}
            <p className="mt-3 text-sm text-muted">
              Independent sources counted: {check.independent}. Each counts by its grade, and repeated reports count once.
            </p>
          </Panel>

          {methods.length > 0 && (
            <Panel title="How this claim spread">
              <ul className="space-y-3 text-sm">
                {methods.map((m) => (
                  <li key={m.id}>
                    <a className={link} href={m.url} target="_blank" rel="noreferrer">{m.name}</a> <span className="font-mono text-xs text-muted">{m.id}</span>
                    <p className="mt-0.5 text-muted">{m.why}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-3 border-t border-border pt-3 text-sm text-muted">Method names come from DISARM, an open list of disinformation methods. They describe what the reports do, not who did it or why.</p>
            </Panel>
          )}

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
                    {e.report.repeats && (
                      <p className="mt-1 text-sm text-warning">
                        {e.report.shared ? `Copies ${e.report.repeats}: ${Math.round(e.report.shared * 100)}% of the wording matches` : `Repeats ${e.report.repeats}`}
                        {e.counted ? "" : ", so it adds no weight"}.
                      </p>
                    )}
                  </div>
                  <label className="text-xs text-muted">
                    {overrides[e.report.id] ? "Your reading" : "Suggested reading"}
                    <select
                      className={`${field} mt-1 w-full text-foreground`}
                      value={e.stance}
                      onChange={(ev) => onCorrect(claim, e.report.id, ev.target.value as Stance)}
                    >
                      {ORDER.map((s) => <option key={s} value={s}>{STANCE[s]}</option>)}
                    </select>
                  </label>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      )}
    </div>
  );
}
