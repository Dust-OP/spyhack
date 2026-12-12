"use client";

import { useState } from "react";
import { methodsFor } from "@/lib/disarm";
import { useReports } from "@/lib/use-reports";
import { checkClaim, type Corrections, type Evidence, type Stance } from "@/lib/verify";
import { button, field, link, Panel, VerdictTag } from "./ui";

const STANCE: Record<Stance, string> = {
  supports: "Supports",
  contradicts: "Contradicts",
  unclear: "Mentions it, unclear",
  unrelated: "Says nothing about it",
};
const ORDER: Stance[] = ["contradicts", "supports", "unclear", "unrelated"];

type Props = { claims: string[]; own: string[]; corrections: Corrections; onCorrect: (claim: string, reportId: string, stance: Stance) => void; onAdd: (claim: string) => void; onRemove: (claim: string) => void };

export function ClaimStep({ claims, own, corrections, onCorrect, onAdd, onRemove }: Props) {
  const { reports } = useReports();
  const [chosen, setChosen] = useState("");
  const [typed, setTyped] = useState("");
  const claim = claims.includes(chosen) ? chosen : (claims[0] ?? "");
  const overrides = corrections[claim] ?? {};
  const check = checkClaim(claim, reports, overrides);
  const evidence = [...check.evidence].sort((a, b) => ORDER.indexOf(a.stance) - ORDER.indexOf(b.stance));
  const spoke = evidence.filter((e) => e.stance !== "unrelated" || overrides[e.report.id]);
  const silent = evidence.filter((e) => !spoke.includes(e));
  const methods = methodsFor(check);
  const total = check.support + check.against;

  const row = (e: Evidence) => (
    <li key={e.report.id} className="grid gap-3 py-3 first:pt-0 last:pb-0">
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
      <label className="text-sm text-muted">
        {overrides[e.report.id] ? "Your reading: " : "How it reads: "}
        <select
          aria-label={`How ${e.report.id} reads`}
          className={`${field} text-foreground`}
          value={e.stance}
          onChange={(ev) => onCorrect(claim, e.report.id, ev.target.value as Stance)}
        >
          {ORDER.map((s) => <option key={s} value={s}>{STANCE[s]}</option>)}
        </select>
      </label>
    </li>
  );

  return (
    <div className="space-y-5">
      <Panel title="What people claim">
        {claims.length > 0 ? (
          <ul className="space-y-2">
            {claims.map((c) => (
              <li key={c} className="flex items-center gap-2">
                <button aria-pressed={c === claim} className={`${button} flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2 text-left`} onClick={() => setChosen(c)}>
                  {c} <VerdictTag verdict={checkClaim(c, reports, corrections[c]).verdict} />
                </button>
                {own.includes(c) && <button className="cursor-pointer px-1 text-sm text-muted hover:text-critical" aria-label={`Remove “${c}”`} onClick={() => onRemove(c)}>Remove</button>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">No report makes a claim about the addresses in this incident.</p>
        )}
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const c = typed.trim(); if (c) { onAdd(c); setChosen(c); setTyped(""); } }}>
          <input aria-label="Statement to check" className={`${field} min-w-0 flex-1`} placeholder="Check something else, such as: Customer data was stolen" value={typed} onChange={(e) => setTyped(e.target.value)} />
          <button className={button}>Check it</button>
        </form>
      </Panel>

      {claim && (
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
              {spoke.map(row)}
            </ul>
            {spoke.length === 0 && <p className="text-muted">No report mentions it.</p>}
            {silent.length > 0 && (
              <details className="mt-3 border-t border-border pt-3 text-sm">
                <summary className="cursor-pointer text-muted hover:text-foreground">{silent.length} {spoke.length ? "other " : ""}report{silent.length === 1 ? " says" : "s say"} nothing about it</summary>
                <ul className="mt-3 divide-y divide-border">{silent.map(row)}</ul>
              </details>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
