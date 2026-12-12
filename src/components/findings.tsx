"use client";

import { useState } from "react";
import type { Report } from "@/lib/case";
import type { Incident, LogEvent } from "@/lib/detect";
import { checkFindings, promptFor, type Finding } from "@/lib/findings";
import { ROUTE, withAi } from "@/lib/route";
import { button, field, Panel, primary } from "./ui";

const VERDICT = { attack: "The log shows an attack", harmless: "The log looks harmless", cannot_tell: "The log does not settle it" };
const same = (a: Finding, b: Finding) => JSON.stringify({ ...a, id: "" }) === JSON.stringify({ ...b, id: "" });

/** Where the case goes if this reading is approved. An unsure AI counts as a reason to ask a person. */
function nextStep(incident: Incident, f: Finding): string {
  const to = withAi(incident, [f]).handling;
  if (to !== incident.handling) return `${f.kind === "log" && f.verdict === "cannot_tell" ? "The AI is unsure, so a person should look. " : ""}Approving this moves the case from “${incident.handling}” to “${to}”.`;
  return incident.handling === ROUTE.now ? "A person is already needed here." : `The case stays in “${incident.handling}”. The AI can move a case up, but never down.`;
}

type Props = { incident: Incident; reports: Report[]; events: LogEvent[]; claims: string[]; approved: Finding[]; onApprove: (f: Finding) => void };

export function Findings({ incident, reports, events, claims, approved, onApprove }: Props) {
  const [answer, setAnswer] = useState("");
  const [turnedDown, setTurnedDown] = useState<string[]>([]);
  const [copied, setCopied] = useState("");
  const [pasting, setPasting] = useState(false);
  const prompt = promptFor(incident, reports, claims);
  const { checked, problem } = answer.trim() ? checkFindings(answer, reports, events) : { checked: [], problem: undefined };
  const real = checked.filter((c) => !c.rejected).length;

  async function copy() {
    setPasting(true);
    try { await navigator.clipboard.writeText(prompt); setCopied("Copied"); } catch { setCopied("Open the prompt below and copy it by hand"); }
  }

  return (
    <Panel title="Add AI findings" side={
      <div className="flex flex-wrap gap-2">
        {!pasting && <button className={button} onClick={() => setPasting(true)}>Paste an answer</button>}
        <button className={button} onClick={copy}>{copied || "Copy the prompt"}</button>
      </div>
    }>
      <p className="text-sm text-muted">
        Give the prompt to any AI you trust with this case, then paste its answer here. We check that every quote is real. Then you decide.
      </p>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted hover:text-foreground">See the prompt</summary>
        <pre className="mt-2 max-h-56 overflow-auto rounded bg-background p-3 font-mono text-xs whitespace-pre-wrap">{prompt}</pre>
      </details>
      {pasting && <textarea aria-label="The AI's answer" rows={4} className={`${field} mt-3 w-full font-mono text-xs`} placeholder="Paste the AI's answer" value={answer} onChange={(e) => { setAnswer(e.target.value); setTurnedDown([]); }} />}
      {problem && <p className="mt-2 text-sm text-warning">{problem}</p>}
      {checked.length > 0 && (
        <>
          <p role="status" className="mt-3 text-sm">{real} of {checked.length} findings have real quotes.{checked.length > real && ` ${checked.length - real} rejected.`}</p>
          <ul className="mt-2 divide-y divide-border">
            {checked.map(({ finding: f, rejected, warning }) => {
              const done = approved.some((a) => same(a, f));
              return (
                <li key={f.id} className="py-3 text-sm">
                  <p>{f.kind === "claim" ? <><span className="font-mono text-accent">{f.report}</span> {f.stance} “{f.claim}”</> : VERDICT[f.verdict] ?? "No verdict"}</p>
                  {f.reason && <p className="mt-0.5 text-muted">{f.reason}</p>}
                  {(f.kind === "claim" ? [{ line: 0, quote: f.quote }] : f.evidence).map((e, i) => (
                    <blockquote key={i} className={`mt-1 border-l-2 pl-3 ${rejected ? "border-critical" : "border-accent"}`}>{e.line > 0 && `Line ${e.line}: `}“{e.quote}”</blockquote>
                  ))}
                  {!rejected && f.kind === "log" && <p className="mt-1">{nextStep(incident, f)}</p>}
                  {warning && <p className="mt-1 text-warning">{warning}</p>}
                  {rejected ? (
                    <p className="mt-2 text-critical">Rejected. {rejected}</p>
                  ) : done ? (
                    <p className="mt-2 text-accent">Approved by you</p>
                  ) : turnedDown.includes(f.id) ? (
                    <p className="mt-2 text-muted">Turned down by you</p>
                  ) : (
                    <div className="mt-2 flex gap-2">
                      <button className={primary} onClick={() => onApprove(f)}>Approve</button>
                      <button className={button} onClick={() => setTurnedDown([...turnedDown, f.id])}>Turn down</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Panel>
  );
}
