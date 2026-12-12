"use client";

import { SEVERITY, type Incident } from "@/lib/detect";
import { button, link, Panel } from "./ui";

export const clock = (t: number) => new Date(t).toISOString().slice(5, 16).replace("T", " ");
export const HANDLING_COLOUR: Record<Incident["handling"], string> = {
  "Needs a person now": "text-critical",
  "Analyst review": "text-warning",
  "Keep on record": "text-muted",
};
const SEVERITY_COLOUR = { 1: "text-muted", 2: "text-foreground", 3: "text-warning", 4: "text-critical" };

type Props = { incident: Incident; /** Confidence before someone changed the log to fool it. */ before?: Incident["confidence"]; excuse: boolean; noLogins: boolean; /** Only the made-up case has a fake approval to add. */ onExcuse?: () => void; onNoLogins: () => void };

export function WhatHappened({ incident, before, excuse, noLogins, onExcuse, onNoLogins }: Props) {
  return (
    <>
      <Panel title="Timeline">
        <ol className="chronology space-y-4">
          {[...incident.alerts].sort((a, b) => a.events[0].time - b.events[0].time).map((a) => (
            <li key={a.id} className="grid grid-cols-[92px_1fr] gap-3">
              <span className="font-mono text-sm text-muted">{clock(a.events[0].time)}</span>
              <div className="min-w-0">
                <p>{a.title} <span className={`text-sm ${SEVERITY_COLOUR[a.severity]}`}>{SEVERITY[a.severity]}</span></p>
                <p className="mt-0.5 text-sm text-muted">{a.why}</p>
                <details className="mt-1 text-sm">
                  <summary className="cursor-pointer text-muted hover:text-foreground">
                    {a.events.length} log line{a.events.length === 1 ? "" : "s"}, {a.technique.name}{a.technique.url && ` (${a.technique.id})`}
                  </summary>
                  {a.technique.url && (
                    <p className="mt-1.5 text-muted">
                      <a className={link} href={a.technique.url} target="_blank" rel="noreferrer">About {a.technique.id} on MITRE ATT&CK</a>
                    </p>
                  )}
                  {a.rules.map((r) => (
                    <p key={r.url} className="mt-1 text-muted">
                      Found by Sigma rule <a className={link} href={r.url} target="_blank" rel="noreferrer">{r.title}</a>, by {r.author}
                    </p>
                  ))}
                  <pre className="mt-1 max-h-40 overflow-auto rounded bg-background p-2 font-mono text-xs">{a.events.map((e) => `${String(e.line).padStart(3)}  ${e.raw}`).join("\n")}</pre>
                </details>
              </div>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel title="Why it has this priority" side={<span className={`text-sm ${HANDLING_COLOUR[incident.handling]}`}>{incident.handling}</span>}>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="text-sm text-muted">Priority {incident.score} of 100</h3>
            <progress aria-label="Incident priority" max={100} value={incident.score} />
            <ul className="mt-1 space-y-1 text-sm">
              {incident.factors.map((f) => (
                <li key={f.label} className="flex justify-between gap-3"><span>{f.label}</span><span className="font-mono">{f.points > 0 ? "+" : ""}{f.points}</span></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm text-muted">
              Confidence: {incident.confidence.toLowerCase()}
              {before && before !== incident.confidence && <span className="text-warning"> (was {before.toLowerCase()})</span>}
            </h3>
            <p className="mt-1 text-sm">{incident.confidenceWhy}</p>
          </div>
        </div>
        {incident.excuses.map((x) => (
          <div key={x.line} className="mt-5 rounded border border-warning p-3 text-sm">
            <p>The log says: “{x.text}”</p>
            <p className="mt-1 text-warning">
              {x.confirmedBy.length
                ? `${x.confirmedBy.join(" and ")} mentions ${x.change}. A person should check that it covers this activity. Priority is unchanged.`
                : `No report graded A or B mentions ${x.change ?? "this approval"}. Anyone who controls the computer could have written it. Priority is unchanged.`}
            </p>
          </div>
        ))}
        {incident.gaps.length > 0 && (
          <div className="mt-5 border-t border-border pt-4">
            <h3 className="text-sm text-muted">What we do not know</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{incident.gaps.map((g) => <li key={g}>{g}</li>)}</ul>
          </div>
        )}
      </Panel>

      <Panel title="Try to fool it">
        <p className="text-sm text-muted">Change the security log the way an attacker might, and see what happens to the most urgent incident.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {onExcuse && <button aria-pressed={excuse} className={`${button} ${excuse ? "border-warning text-warning" : ""}`} onClick={onExcuse}>
            {excuse ? "Remove the fake approval" : "Add a fake approval to the log"}
          </button>}
          <button aria-pressed={noLogins} className={`${button} ${noLogins ? "border-warning text-warning" : ""}`} onClick={onNoLogins}>
            {noLogins ? "Bring back the login logs" : "Remove all login logs"}
          </button>
        </div>
      </Panel>
    </>
  );
}
