"use client";

import { useState } from "react";
import { FAKE_EXCUSE, sampleAttackLines, sampleLog } from "@/lib/case";
import { analyse, reportsAbout, scoreDetection, SEVERITY, type Incident } from "@/lib/detect";
import { compareExplanations, type Changes } from "@/lib/explain";
import type { Finding } from "@/lib/findings";
import { DATA_DATES } from "@/lib/open-data";
import { answerFor, defaultQuestion, planFor } from "@/lib/plan";
import { incidentKey as keyOf, openIncident, setCheckReports, setCorrections, setLog, setSelectedKey, setStep, useCase } from "@/lib/use-case";
import { useReports } from "@/lib/use-reports";
import { CaseReport } from "./case-report";
import { ClaimStep } from "./claim-step";
import { ExplainStep } from "./explain-step";
import { Findings } from "./findings";
import { PlanStep } from "./plan-step";
import { ReportsStep } from "./reports-step";
import { button, field, link, Panel, primary, VerdictTag } from "./ui";

const clock = (t: number) => new Date(t).toISOString().slice(5, 16).replace("T", " ");
const SEVERITY_COLOUR = { 1: "text-muted", 2: "text-foreground", 3: "text-warning", 4: "text-critical" };
const HANDLING_COLOUR: Record<Incident["handling"], string> = {
  "Needs a person now": "text-critical",
  "Analyst review": "text-warning",
  "Keep on record": "text-muted",
};
type Decision = "approved" | "rejected";
const STEPS = ["Plan", "What happened", "What reports say", "Is it true?", "Best explanation", "Response"];

export function IncidentApp() {
  const { reports } = useReports();
  const { log, selectedKey, step, checkReports, corrections } = useCase();
  const [excuse, setExcuse] = useState(false);
  const [noLogins, setNoLogins] = useState(false);
  const [plans, setPlans] = useState<Record<string, { question?: string; extra: string[] }>>({});
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});

  const [findings, setFindings] = useState<Record<string, Finding[]>>({});
  const [ratings, setRatings] = useState<Record<string, Changes>>({});

  const tampered = [
    ...log.split("\n").filter((l) => !noLogins || !/^\S+\s+auth\s/.test(l.trim())),
    ...(excuse ? [FAKE_EXCUSE] : []),
  ].join("\n");
  const { events, rejected, incidents } = analyse(tampered, reports, checkReports, corrections);
  const incident = incidents.find((i) => keyOf(i) === selectedKey) ?? incidents[0];
  const before = tampered === log ? undefined : analyse(log, reports, checkReports, corrections).incidents[0];
  const planKey = incident ? incident.title : "";
  const plan = plans[planKey] ?? { extra: [] };
  const setPlan = (change: Partial<typeof plan>) => setPlans({ ...plans, [planKey]: { ...plan, ...change } });
  const needs = incident ? planFor(incident, reports, plan.extra, corrections) : [];
  const compared = incident ? compareExplanations(incident, reports, checkReports, ratings[keyOf(incident)]) : null;
  const score = tampered === sampleLog ? scoreDetection(incidents, sampleAttackLines) : null;

  return (
    <div className="space-y-5">
      <label className="review-toggle">
        <input type="checkbox" className="accent-accent" checked={checkReports} onChange={() => setCheckReports(!checkReports)} />
        <span>Check reports before acting on them{!checkReports && <strong className="block text-warning">Off · Unverified reports may affect responses</strong>}</span>
      </label>

      {!incident ? (
        <Panel title="No incidents"><p className="text-muted">The rules found nothing suspicious in this log.</p></Panel>
      ) : (
        <div className="review-grid grid gap-5 items-start xl:grid-cols-[300px_minmax(0,1fr)]">
          <Panel title="Incidents by priority">
            <ul className="space-y-2">
              {incidents.map((i) => (
                <li key={keyOf(i)}>
                  <button
                    aria-pressed={i === incident}
                    onClick={() => {
                      openIncident(keyOf(i));
                      // Move past the stacked incident list on a small screen.
                      if (window.matchMedia("(max-width: 1279px)").matches) {
                        document.getElementById("active-case")?.focus();
                      }
                    }}
                    className={`w-full cursor-pointer rounded border p-3 text-left focus-visible:outline-2 focus-visible:outline-accent ${i === incident ? "border-accent" : "border-border hover:border-muted"}`}
                  >
                    <span className="flex justify-between gap-2 text-sm"><span className={HANDLING_COLOUR[i.handling]}>{i.handling}</span><span className="font-mono">{i.score}</span></span>
                    <span className="mt-1 block">{i.title}</span>
                    <span className="mt-1 block text-sm text-muted">{i.alerts.length} alert{i.alerts.length === 1 ? "" : "s"}, {clock(i.events[0].time)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Panel>

          <div className="min-w-0 space-y-5">
            <h2 id="active-case" tabIndex={-1} className="case-title"><span>{incident.id}</span>{incident.title}</h2>
            <nav className="stages" aria-label="Steps for this incident">
              <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-6">
                {STEPS.map((name, n) => (
                  <li key={name}>
                    <button
                      aria-current={n === step ? "step" : undefined}
                      onClick={() => setStep(n)}
                      className={`w-full cursor-pointer rounded border px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-accent ${n === step ? "border-accent bg-panel" : "border-border text-muted hover:border-muted"}`}
                    >
                      <span>0{n + 1}</span> {name}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>

            {step === 0 && (
              <PlanStep
                key={keyOf(incident)}
                question={plan.question ?? defaultQuestion(incident)}
                onQuestion={(question) => setPlan({ question })}
                answer={answerFor(incident, needs)}
                needs={needs}
                onAdd={(claim) => setPlan({ extra: [...new Set([...plan.extra, claim])] })}
                onRemove={(claim) => setPlan({ extra: plan.extra.filter((c) => c !== claim) })}
              />
            )}
            {step === 1 && (
              <>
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
                        {before && incident === incidents[0] && before.confidence !== incident.confidence && <span className="text-warning"> (was {before.confidence.toLowerCase()})</span>}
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
                    <button aria-pressed={excuse} className={`${button} ${excuse ? "border-warning text-warning" : ""}`} onClick={() => { setExcuse(!excuse); setSelectedKey(""); }}>
                      {excuse ? "Remove the fake approval" : "Add a fake approval to the log"}
                    </button>
                    <button aria-pressed={noLogins} className={`${button} ${noLogins ? "border-warning text-warning" : ""}`} onClick={() => { setNoLogins(!noLogins); setSelectedKey(""); }}>
                      {noLogins ? "Bring back the login logs" : "Remove all login logs"}
                    </button>
                  </div>
                </Panel>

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
                              {a.events.length} log line{a.events.length === 1 ? "" : "s"}, {a.technique.name} ({a.technique.id})
                            </summary>
                            <p className="mt-1.5 text-muted">
                              <a className={link} href={a.technique.url} target="_blank" rel="noreferrer">About {a.technique.id} on MITRE ATT&CK</a>
                            </p>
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
              </>
            )}

            {step === 2 && <ReportsStep key={keyOf(incident)} related={reportsAbout(incident, reports)} />}
            {step === 3 && (
              <>
              <ClaimStep
                key={keyOf(incident)}
                claims={[...incident.intel.map((m) => m.claim), ...plan.extra]}
                corrections={corrections}
                onCorrect={(claim, id, stance) => setCorrections({ ...corrections, [claim]: { ...corrections[claim], [id]: stance } })}
              />
              <Findings
                key={`ai-${keyOf(incident)}`}
                incident={incident}
                reports={reportsAbout(incident, reports)}
                events={events}
                claims={[...incident.intel.map((m) => m.claim), ...plan.extra]}
                approved={findings[keyOf(incident)] ?? []}
                onApprove={(f) => {
                  setFindings({ ...findings, [keyOf(incident)]: [...(findings[keyOf(incident)] ?? []), f] });
                  if (f.kind !== "claim") return;
                  // The AI only says how a report reads. Our own rules still decide the verdict.
                  setCorrections({ ...corrections, [f.claim]: { ...corrections[f.claim], [f.report]: f.stance } });
                  if (!incident.intel.some((m) => m.claim === f.claim)) setPlan({ extra: [...new Set([...plan.extra, f.claim])] });
                }}
              />
              </>
            )}

            {step === 4 && compared && (
              <ExplainStep compared={compared} onChange={(changes) => setRatings({ ...ratings, [keyOf(incident)]: changes })} changes={ratings[keyOf(incident)] ?? {}} />
            )}

            {step === 5 && (
              <>
                {incident.intel.length > 0 && (
                  <Panel title="What reports say">
                    <ul className="space-y-3 text-sm">
                      {incident.intel.map((m) => (
                        <li key={m.ip}>
                          <p className="mb-1.5">“{m.claim}”</p>
                          {checkReports ? <VerdictTag verdict={m.verdict} /> : <span className="text-warning">Not checked, treated as true</span>}
                          <p className="mt-1.5 text-muted">For: {m.reports.join(", ") || "none"}. {checkReports && <>Against: {m.against.join(", ") || "none"}.</>}</p>
                        </li>
                      ))}
                    </ul>
                  </Panel>
                )}
                <Panel title="Response options">
                  {incident.actions.some((a) => !a.held) && compared?.ranked.find((e) => e.id === "normal")?.open && (
                    <p className="mb-4 rounded border border-warning p-3 text-sm text-warning">“Normal or approved company work” is not ruled out. {compared.ranked.find((e) => e.id === "normal")?.test}</p>
                  )}
                  {incident.actions.length === 0 && <p className="text-sm text-muted">No action suggested.</p>}
                  <ul className="space-y-4">
                    {incident.actions.map((a) => {
                      const key = `${keyOf(incident)}|${a.id}`;
                      const decision = a.held ? undefined : decisions[key];
                      return (
                        <li key={a.id} className="text-sm">
                          <p className="text-base">{a.title}</p>
                          <p className="mt-0.5 text-muted">{a.effect}</p>
                          {a.held ? (
                            <p className="mt-2 rounded border border-warning p-2 text-warning">On hold. {a.held}</p>
                          ) : decision ? (
                            <p className="mt-2 flex items-center justify-between gap-2">
                              <span className={decision === "approved" ? "text-accent" : "text-critical"}>{decision === "approved" ? "Approved" : "Rejected"}</span>
                              <button className={button} onClick={() => setDecisions(Object.fromEntries(Object.entries(decisions).filter(([k]) => k !== key)))}>Undo</button>
                            </p>
                          ) : (
                            <div className="mt-2 flex gap-2">
                              <button className={primary} onClick={() => setDecisions({ ...decisions, [key]: "approved" })}>Approve</button>
                              <button className={button} onClick={() => setDecisions({ ...decisions, [key]: "rejected" })}>Reject</button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-4 border-t border-border pt-3 text-sm text-muted">Approving records your decision here. This demo does not change any real system.</p>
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
                    <p className="mb-3 text-sm text-muted">What MITRE ATT&CK recommends for the techniques seen here. The ones that cover most come first.</p>
                    <ul className="space-y-2 text-sm">
                      {incident.fixes.map((f) => (
                        <li key={f.id}>
                          <a className={link} href={f.url} target="_blank" rel="noreferrer">{f.name}</a>
                          <span className="text-muted"> helps with {f.covers.join(", ")}</span>
                        </li>
                      ))}
                    </ul>
                  </Panel>
                )}
                <CaseReport checkReports={checkReports} corrections={corrections} incident={incident} question={plan.question} extra={plan.extra} changes={ratings[keyOf(incident)]} findings={findings[keyOf(incident)]} decided={Object.fromEntries(incident.actions.flatMap((a) => { const d = a.held ? undefined : decisions[`${keyOf(incident)}|${a.id}`]; return d ? [[a.id, d]] : []; }))} />
              </>
            )}

            {step < STEPS.length - 1 && (
              <button
                className={primary}
                onClick={() => {
                  setStep(step + 1);
                  document.getElementById("active-case")?.focus();
                  document.getElementById("active-case")?.scrollIntoView({ block: "start" });
                }}
              >
                Next: {STEPS[step + 1]}
              </button>
            )}
          </div>
        </div>
      )}

      {(!incident || step === 1) && (
        <Panel title="Security log" side={log !== sampleLog && <button className={button} onClick={() => setLog(sampleLog)}>Restore sample</button>}>
          <textarea aria-label="Security log" spellCheck={false} rows={10} wrap="off" className={`${field} w-full font-mono text-xs`} value={log} onChange={(e) => setLog(e.target.value)} />
          {rejected.length > 0 && <p className="mt-2 text-sm text-warning">Could not read line{rejected.length === 1 ? "" : "s"} {rejected.slice(0, 10).join(", ")}{rejected.length > 10 ? ` and ${rejected.length - 10} more` : ""}.</p>}
          {score && (
            <p className="mt-2 text-sm text-muted">
              On this made-up sample, {score.caught} of {score.total} attack lines reached a person, with {score.falseAlarms} harmless line{score.falseAlarms === 1 ? "" : "s"} sent too.
            </p>
          )}
        </Panel>
      )}
    </div>
  );
}
