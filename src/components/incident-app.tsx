"use client";

import { useState } from "react";
import { FAKE_EXCUSE, sampleAttackLines, sampleLog, splitCase } from "@/lib/case";
import { analyse, parseLog, reportsAbout, scoreDetection } from "@/lib/detect";
import { compareExplanations, type Changes } from "@/lib/explain";
import { linkCopies } from "@/lib/origin";
import { answerFor, defaultQuestion, planFor } from "@/lib/plan";
import { approveFinding, EVIDENCE, incidentKey as keyOf, isEvidence, openIncident, setCorrections, setLog, setSelectedKey, setStep, useCase } from "@/lib/use-case";
import { useReports } from "@/lib/use-reports";
import { withAi } from "@/lib/route";
import { checkClaim } from "@/lib/verify";
import { AddEvidence } from "./add-evidence";
import { AnswerTab, type Decision } from "./answer-tab";
import { CaseReport } from "./case-report";
import { ClaimStep } from "./claim-step";
import { ExplainStep } from "./explain-step";
import { Findings } from "./findings";
import { Fold } from "./fold";
import { ReportsStep } from "./reports-step";
import { button, field, Panel } from "./ui";
import { UnflaggedLines } from "./unflagged-lines";
import { clock, HANDLING_COLOUR, WhatHappened } from "./what-happened";

const TABS = [
  { name: "Answer", step: 0, shows: (n: number) => n === 0 || n === 5 },
  { name: "Evidence", step: EVIDENCE.happened, shows: isEvidence },
  { name: "Report", step: 6, shows: (n: number) => n === 6 },
];
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function IncidentApp() {
  const { reports } = useReports();
  const { log, selectedKey, step, checkReports, corrections, findings, raised } = useCase();
  const [excuse, setExcuse] = useState(false);
  const [noLogins, setNoLogins] = useState(false);
  const [plans, setPlans] = useState<Record<string, { question?: string; extra: string[] }>>({});
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [ratings, setRatings] = useState<Record<string, Changes>>({});

  const { hasSample } = splitCase(log, reports);
  const tampered = [
    ...log.split("\n").filter((l) => !noLogins || !parseLog(l).events.some((e) => e.kind === "auth")),
    ...(excuse && hasSample ? [FAKE_EXCUSE] : []),
  ].join("\n");
  const { events, rejected, incidents: found } = analyse(tampered, reports, checkReports, corrections, raised);
  const incidents = found.map((i) => withAi(i, findings[keyOf(i)])).sort((a, b) => b.score - a.score);
  const incident = incidents.find((i) => keyOf(i) === selectedKey) ?? incidents[0];
  const score = tampered === sampleLog ? scoreDetection(incidents, sampleAttackLines) : null;

  const logBox = (
    <Panel title="Security log" side={hasSample && log !== sampleLog && <button className={button} onClick={() => setLog(sampleLog)}>Restore sample</button>}>
      <details>
        <summary className="cursor-pointer text-sm text-muted hover:text-foreground">See or edit the {count(events.length, "line")}</summary>
        <textarea aria-label="Security log" spellCheck={false} rows={10} wrap="off" className={`${field} mt-3 w-full font-mono text-xs`} value={log} onChange={(e) => setLog(e.target.value)} />
      </details>
      {rejected.length > 0 && <p className="mt-2 text-sm text-warning">Could not read line{rejected.length === 1 ? "" : "s"} {rejected.slice(0, 10).join(", ")}{rejected.length > 10 ? ` and ${rejected.length - 10} more` : ""}.</p>}
      {score && (
        <p className="mt-2 text-sm text-muted">
          On this made-up sample, {score.caught} of {score.total} attack lines reached a person, with {score.falseAlarms} harmless line{score.falseAlarms === 1 ? "" : "s"} sent too.
        </p>
      )}
    </Panel>
  );

  const flagged = new Set(incidents.flatMap((i) => i.events));
  const unflagged = <UnflaggedLines events={events.filter((e) => !flagged.has(e))} />;

  if (!incident)
    return (
      <div className="space-y-5">
        <AddEvidence />
        <Panel title="No incidents"><p className="text-muted">{events.length ? "The rules found nothing suspicious in this log." : "Add log lines or a log file above to find incidents."}</p></Panel>
        {logBox}
        {unflagged}
      </div>
    );

  const key = keyOf(incident);
  const plan = plans[incident.title] ?? { extra: [] };
  const setPlan = (change: Partial<typeof plan>) => setPlans({ ...plans, [incident.title]: { ...plan, ...change } });
  const needs = planFor(incident, reports, plan.extra, corrections);
  const compared = compareExplanations(incident, reports, checkReports, ratings[key]);
  const before = tampered === log || incident !== incidents[0] ? undefined : analyse(log, reports, checkReports, corrections, raised).incidents[0]?.confidence;
  const related = reportsAbout(incident, reports);
  const copies = linkCopies(reports).filter((r) => r.repeats && related.some((x) => x.id === r.id)).length;
  const claims = [...new Set([...incident.intel.map((m) => m.claim), ...plan.extra])];
  const verdicts = claims.map((c) => checkClaim(c, reports, corrections[c]).verdict);
  const decided = Object.fromEntries(incident.actions.flatMap((a) => { const d = a.held ? undefined : decisions[`${key}|${a.id}`]; return d ? [[a.id, d]] : []; }));
  const fold = (n: number) => ({ open: step === n, onToggle: () => setStep(step === n ? EVIDENCE.allClosed : n) });

  return (
    <div className="space-y-5">
      <AddEvidence incident={incident} />
      <div className="review-grid grid items-start gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
        <Panel title="Incidents by priority">
          <ul className="space-y-2">
            {incidents.map((i) => (
              <li key={keyOf(i)}>
                <button
                  aria-pressed={i === incident}
                  onClick={() => {
                    openIncident(keyOf(i));
                    // Move past the stacked incident list on a small screen.
                    if (window.matchMedia("(max-width: 1279px)").matches) document.getElementById("active-case")?.focus();
                  }}
                  className={`w-full cursor-pointer rounded border p-3 text-left focus-visible:outline-2 focus-visible:outline-accent ${i === incident ? "border-accent" : "border-border hover:border-muted"}`}
                >
                  <span className="flex justify-between gap-2 text-sm"><span className={HANDLING_COLOUR[i.handling]}>{i.handling}</span><span className="font-mono">{i.score}</span></span>
                  <span className="mt-1 block">{i.title}</span>
                  <span className="mt-1 block text-sm text-muted">{count(i.alerts.length, "alert")}, {clock(i.events[0].time)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="min-w-0 space-y-5">
          <h2 id="active-case" tabIndex={-1} className="case-title"><span>{incident.id}</span>{incident.title}</h2>
          <nav className="stages" aria-label="Parts of this incident">
            <ul className="grid grid-cols-3 gap-2">
              {TABS.map((t) => (
                <li key={t.name}>
                  <button
                    aria-current={t.shows(step) ? "step" : undefined}
                    onClick={() => setStep(t.step)}
                    className="w-full cursor-pointer justify-center rounded border border-border px-3 py-2 text-muted hover:border-muted focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {t.name}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {TABS[0].shows(step) && (
            <AnswerTab
              key={key} incident={incident} question={plan.question ?? defaultQuestion(incident)} onQuestion={(question) => setPlan({ question })}
              answer={answerFor(incident, needs, !!compared.best)} needs={needs} compared={compared} checkReports={checkReports} decided={decided}
              onDecide={(action, decision) => {
                const next = { ...decisions };
                if (decision) next[`${key}|${action}`] = decision;
                else delete next[`${key}|${action}`];
                setDecisions(next);
              }}
            />
          )}

          {isEvidence(step) && (
            <>
              <Fold title="What happened" result={`${count(incident.alerts.length, "alert")} on ${incident.hosts.join(", ")}. Priority ${incident.score} of 100, ${incident.confidence.toLowerCase()} confidence.`} {...fold(EVIDENCE.happened)}>
                <WhatHappened incident={incident} before={before} excuse={excuse} noLogins={noLogins} onExcuse={!hasSample ? undefined : () => { setExcuse(!excuse); setSelectedKey(""); }} onNoLogins={() => { setNoLogins(!noLogins); setSelectedKey(""); }} />
                {logBox}
              </Fold>
              <Fold title="What reports say" result={`${count(related.length, "report")} mention${related.length === 1 ? "s" : ""} this incident.${copies ? ` ${copies} ${copies === 1 ? "is a copy" : "are copies"}.` : ""}`} {...fold(EVIDENCE.reports)}>
                <ReportsStep key={key} related={related} />
              </Fold>
              <Fold
                title="Is it true?"
                result={claims.length ? `${[...new Set(verdicts)].map((v) => `${verdicts.filter((x) => x === v).length} ${v.toLowerCase()}`).join(", ")}.` : "No report makes a claim about the addresses here."}
                {...fold(EVIDENCE.claims)}
              >
                <ClaimStep
                  key={key} claims={claims} own={plan.extra} corrections={corrections}
                  onCorrect={(claim, id, stance) => setCorrections({ ...corrections, [claim]: { ...corrections[claim], [id]: stance } })}
                  onAdd={(claim) => setPlan({ extra: [...new Set([...plan.extra, claim])] })}
                  onRemove={(claim) => setPlan({ extra: plan.extra.filter((c) => c !== claim) })}
                />
                <Findings
                  key={`ai-${key}`} incident={incident} reports={related} events={events} claims={claims} approved={findings[key] ?? []}
                  onApprove={(f) => {
                    approveFinding(key, f);
                    if (f.kind !== "claim") return;
                    // The AI only says how a report reads. Our own rules still decide the verdict.
                    setCorrections({ ...corrections, [f.claim]: { ...corrections[f.claim], [f.report]: f.stance } });
                    if (!incident.intel.some((m) => m.claim === f.claim)) setPlan({ extra: [...new Set([...plan.extra, f.claim])] });
                  }}
                />
              </Fold>
              <Fold title="Best explanation" result={compared.best ? `“${compared.best.title}” fits best.` : "Not settled yet."} {...fold(EVIDENCE.explanation)}>
                <ExplainStep compared={compared} onChange={(changes) => setRatings({ ...ratings, [key]: changes })} changes={ratings[key] ?? {}} />
              </Fold>
            </>
          )}

          {TABS[2].shows(step) && (
            <CaseReport checkReports={checkReports} corrections={corrections} incident={incident} question={plan.question} extra={plan.extra} changes={ratings[key]} findings={findings[key]} decided={decided} />
          )}
        </div>
      </div>
      {unflagged}
    </div>
  );
}
