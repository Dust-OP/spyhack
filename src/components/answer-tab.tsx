"use client";

import { useState } from "react";
import type { Incident } from "@/lib/detect";
import type { Comparison } from "@/lib/explain";
import { DATA_DATES } from "@/lib/open-data";
import type { Need, Status } from "@/lib/plan";
import { setCheckReports } from "@/lib/use-case";
import { button, field, link, Panel, primary } from "./ui";

export type Decision = "approved" | "rejected";
const COLOUR: Record<Status, string> = {
  Answered: "text-accent", "Partly answered": "text-warning", Conflicting: "text-critical", "Not answered": "text-critical",
};

type Props = {
  incident: Incident; question: string; onQuestion: (q: string) => void; answer: string; needs: Need[]; compared: Comparison;
  checkReports: boolean; decided: Record<string, Decision>; onDecide: (action: string, decision?: Decision) => void;
};

/** What a person needs to act: the answer, what to do, and what is still unknown. */
export function AnswerTab({ incident, question, onQuestion, answer, needs, compared, checkReports, decided, onDecide }: Props) {
  const [changing, setChanging] = useState(false);
  const next = needs.find((n) => n.next);
  const open = needs.filter((n) => n.status !== "Answered"), answered = needs.filter((n) => n.status === "Answered");
  const normal = compared.ranked.find((e) => e.id === "normal");
  const row = (n: Need) => (
    <li key={n.id} className="grid gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[1fr_130px]">
      <p>{n.question}</p>
      <p className={`text-sm sm:text-right ${COLOUR[n.status]}`}>{n.status}</p>
      <div className="text-sm text-muted sm:col-span-2">
        <p>{n.found}{n.from.length > 0 && <span className="font-mono text-xs"> [{n.from.join(", ")}]</span>}</p>
        {n.next && <p className="mt-0.5 text-foreground">Next: {n.next}</p>}
      </div>
    </li>
  );

  return (
    <>
      <Panel title="Answer" side={<button className="cursor-pointer text-sm text-muted underline underline-offset-2 hover:text-accent" aria-expanded={changing} onClick={() => setChanging(!changing)}>{changing ? "Done" : "Change the question"}</button>}>
        {changing
          ? <input aria-label="Question" className={`${field} w-full`} value={question} onChange={(e) => onQuestion(e.target.value)} />
          : <p className="text-sm text-muted">{question}</p>}
        <p className="mt-2 text-lg">{answer}</p>
        <p className="mt-2">{compared.summary}</p>
        {next && <p className="mt-3 rounded border border-accent p-3 text-sm"><span className="text-muted">Find out next: </span>{next.next}</p>}
      </Panel>

      <Panel title="Response">
        {incident.actions.some((a) => !a.held) && normal?.open && (
          <p className="mb-4 rounded border border-warning p-3 text-sm text-warning">“Normal or approved company work” is not ruled out. {normal.test}</p>
        )}
        {incident.actions.length === 0 && <p className="text-sm text-muted">No action suggested.</p>}
        <ul className="divide-y divide-border">
          {incident.actions.map((a) => (
            <li key={a.id} className="flex flex-col gap-2 py-3 text-sm first:pt-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <div className="min-w-0">
                <p className="text-base">{a.title}</p>
                <p className="mt-0.5 text-muted">{a.effect}</p>
                {a.held && <p className="mt-1 text-warning">On hold. {a.held}</p>}
              </div>
              {a.held ? null : decided[a.id] ? (
                <p className="flex flex-none items-center gap-3">
                  <span className={decided[a.id] === "approved" ? "text-accent" : "text-critical"}>{decided[a.id] === "approved" ? "Approved" : "Rejected"}</span>
                  <button className={button} onClick={() => onDecide(a.id)}>Undo</button>
                </p>
              ) : (
                <div className="flex flex-none gap-2">
                  <button className={primary} onClick={() => onDecide(a.id, "approved")}>Approve</button>
                  <button className={button} onClick={() => onDecide(a.id, "rejected")}>Reject</button>
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-2 border-t border-border pt-3 text-sm text-muted">
          <label className="flex w-fit cursor-pointer items-center gap-3 text-foreground">
            <input type="checkbox" className="accent-accent" checked={checkReports} onChange={() => setCheckReports(!checkReports)} />
            Check reports before acting on them
          </label>
          {!checkReports && <p className="mt-1 text-warning">Off. Reports nobody has checked can now lead to a response.</p>}
          <p className="mt-2">Approving records your decision here. This demo does not change any real system.</p>
        </div>
      </Panel>

      <Panel title="What we still need to find out" side={<span className="text-sm text-muted">{answered.length} of {needs.length} answered</span>}>
        {open.length ? <ul className="divide-y divide-border">{open.map(row)}</ul> : <p className="text-muted">Every question has an answer.</p>}
        {answered.length > 0 && (
          <details className="mt-3 border-t border-border pt-3">
            <summary className="cursor-pointer text-sm text-muted hover:text-foreground">See what is already answered</summary>
            <ul className="mt-3 divide-y divide-border">{answered.map(row)}</ul>
          </details>
        )}
      </Panel>

      {incident.weaknesses.length > 0 && (
        <Panel title="Known weaknesses on these systems">
          <ul className="space-y-3 text-sm">
            {incident.weaknesses.map((w) => (
              <li key={`${w.cve}${w.host}`}>
                <p className="text-base">{w.cve} on {w.host}</p>
                {w.exploited ? (
                  <>
                    <p className="mt-0.5 text-muted">{w.exploited.name}</p>
                    <p className="mt-1.5 text-warning">
                      Attackers are known to use this{w.exploited.ransomware ? ", including in ransomware attacks" : ""}. On the CISA list since {w.exploited.added}.
                    </p>
                    {w.exploited.epss !== null && <p className="mt-1">Chance of attempts somewhere in the next 30 days: {(w.exploited.epss * 100).toFixed(1)}% (EPSS)</p>}
                  </>
                ) : (
                  <p className="mt-0.5 text-muted">Not on the CISA list of weaknesses used in attacks.</p>
                )}
                <p className="mt-1 text-muted">Reported by {w.reports.join(", ")}. This does not show it was used here.</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-border pt-3 text-sm text-muted">CISA list from {DATA_DATES.kev}, EPSS scores from {DATA_DATES.epss}.</p>
        </Panel>
      )}

      {incident.fixes.length > 0 && (
        <Panel title="Stop it happening again">
          <details>
            <summary className="cursor-pointer text-sm text-muted hover:text-foreground">{incident.fixes.length} things that help against what was seen here, starting with {incident.fixes[0].name}</summary>
            <p className="mt-3 text-sm text-muted">What MITRE ATT&CK recommends. The ones that cover most come first.</p>
            <ul className="mt-2 space-y-2 text-sm">
              {incident.fixes.map((f) => (
                <li key={f.id}>
                  <a className={link} href={f.url} target="_blank" rel="noreferrer">{f.name}</a>
                  <span className="text-muted"> helps with {f.covers.join(", ")}</span>
                </li>
              ))}
            </ul>
          </details>
        </Panel>
      )}
    </>
  );
}
