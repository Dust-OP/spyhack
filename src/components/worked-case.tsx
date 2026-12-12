import Link from "next/link";
import type { ReactNode } from "react";
import type { Finding } from "@/lib/findings";
import { workedCase } from "@/lib/worked-case";
import { OpenStep } from "./open-step";
import { link, Panel, VerdictTag } from "./ui";

const clock = (t: number) => new Date(t).toISOString().slice(11, 16);
const n = (value: number) => value.toLocaleString("en-GB");
const list = (ids: string[]) => ids.join(" and ");
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

type Worker = "App" | "AI" | "Person";
const WORKER: Record<Worker, string> = { App: "border-border text-muted", AI: "border-lav text-lav", Person: "border-accent text-accent" };
const STATUS: Record<string, string> = { Answered: "text-accent", "Partly answered": "text-warning", Conflicting: "text-warning", "Not answered": "text-critical" };
const AI_VERDICT = { attack: "Attack", harmless: "Harmless", cannot_tell: "Cannot tell" };
const STAGES = ["Plan", "Collect", "Process", "Check", "Analyse", "Report", "Respond"];

function Stage({ at, question, by, goesIn, comesOut, open, children }: { at: number; question: string; by: Worker[]; goesIn: string; comesOut: string; open: ReactNode; children: ReactNode }) {
  return (
    <li id={`stage-${at}`} className="scroll-mt-4">
      <div className="rounded-[15px] border border-border bg-panel p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="flex items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-lav font-mono text-sm font-semibold text-background">{at}</span>
            <div>
              <h2 className="text-lg leading-tight font-semibold">{STAGES[at - 1]}</h2>
              <p className="text-sm text-muted">{question}</p>
            </div>
          </div>
          <p className="flex flex-wrap gap-1.5 text-xs">
            <span className="sr-only">Done by: </span>
            {by.map((w) => <span key={w} className={`rounded border px-2 py-0.5 ${WORKER[w]}`}>{w}</span>)}
          </p>
        </div>
        <div className="mt-4 grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <dl className="space-y-3 text-sm">
            <div><dt className="text-muted">Goes in</dt><dd className="mt-0.5">{goesIn}</dd></div>
            <div><dt className="text-muted">Comes out</dt><dd className="mt-0.5 font-medium">{comesOut}</dd></div>
            <div>{open}</div>
          </dl>
          <div className="text-sm">{children}</div>
        </div>
      </div>
    </li>
  );
}

/** What the AI said about one claim, next to the words it quoted. */
function AiReading({ findings }: { findings: Extract<Finding, { kind: "claim" }>[] }) {
  return (
    <ul className="mt-2 space-y-2">
      {findings.map((f) => (
        <li key={f.id} className="border-l-2 border-lav pl-3">
          <p><span className="font-mono">{f.report}</span> {f.stance} it: “{f.quote}”</p>
          <p className="text-muted">{f.reason}</p>
        </li>
      ))}
    </ul>
  );
}

export function WorkedCase() {
  const c = workedCase();
  const { attack, rumour, needs, held, backup } = c;
  const address = rumour.incident.intel[0].ip;
  // Same as incidentKey in use-case.ts, which only runs in the browser.
  const keyOf = (i: typeof attack.incident) => `${i.alerts[0].title}|${i.events[0].raw}`;
  const step = (which: typeof attack, at: number, text = "Open this step in the app") => <OpenStep incident={keyOf(which.incident)} step={at}>{text}</OpenStep>;
  const urgent = c.incidents.filter((i) => i.handling === "Needs a person now").length;
  const open = needs.filter((x) => x.status !== "Answered");
  const checked = [...attack.checked, ...rumour.checked];
  const quotes = checked.filter((x) => !x.rejected).length;
  const timeline = [...attack.incident.alerts].sort((a, b) => a.events[0].time - b.events[0].time);

  const funnel = [
    { value: c.events.length, label: "log lines" },
    { value: c.alerts.length, label: "alerts" },
    { value: c.incidents.length, label: "incidents" },
    { value: urgent, label: urgent === 1 ? "needs a person now" : "need a person now" },
  ];
  const solved = [
    ["Too many alerts to read", `${n(c.events.length)} log lines became ${plural(c.incidents.length, "incident")}, and ${urgent} of them needs a person now.`, 3],
    ["Clues spread over many places", `${attack.incident.confidenceWhy} ${c.reports.length} reports were graded and compared.`, 3],
    ["False information during an attack", `The claim about ${address} was contradicted, and the response that relied on it was put on hold.`, 4],
    ["AI that sounds sure but may be wrong", "The AI must quote its evidence, and code checks each quote. It cannot lower a priority or approve a response.", 4],
    ["Not knowing what is still unknown", `${open.length} of ${needs.length} questions are listed as open, each with a next step.`, 6],
    ["Deciding under pressure", "Each response says what it would do, and a person decides.", 7],
  ] as const;

  return (
    <div className="space-y-5">
      <Panel title="The short version">
        <div className="grid gap-5 lg:grid-cols-3">
          <div>
            <h3 className="text-sm text-muted">The problem</h3>
            <p className="mt-1">Staff at Northgate Logistics arrive to find their files locked. A forum post names the attacker&apos;s address and says “Block it now.”</p>
          </div>
          <div>
            <h3 className="text-sm text-muted">What we found</h3>
            <p className="mt-1">It was a real attack, but it came from a different address. The one in the post is the company&apos;s own backup server.</p>
          </div>
          <div>
            <h3 className="text-sm text-muted">Why it matters</h3>
            <p className="mt-1">{backup.from} sent {n(backup.mb)} MB to that server about {backup.hoursBefore} hours before the attack. It may hold the clean copy needed to restore the files.{c.offeredUnchecked && " Without the check, the app would have offered to block it."}</p>
          </div>
        </div>
        <p className="mt-4 border-t border-border pt-3 text-sm text-muted">This is a finished example, not a live run. The company and its data are made up. The results come from the same code as the rest of the app.</p>
      </Panel>

      <nav aria-label="Stages">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
          {STAGES.map((name, i) => (
            <li key={name}>
              <a href={`#stage-${i + 1}`} className="flex h-full items-center gap-2 rounded-lg border border-border bg-panel px-3 py-2 text-sm font-medium hover:border-lav">
                <span className="font-mono text-xs text-lav">{i + 1}</span>{name}
              </a>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-sm text-muted">Each stage uses what the one before it found. Questions still open at the end go back to stage 1. “App” means written rules, “AI” means a language model, and “Person” means someone decides.</p>
      </nav>

      <ol className="space-y-4">
        <Stage at={1} question="What do we need to find out?" by={["App", "Person"]} goesIn="Locked files, and a first look at the logs" comesOut={`${needs.length} questions to answer`} open={step(attack, 0)}>
          <p className="mb-2">The app suggests the questions. A person can change the main one and add more.</p>
          <ul className="list-disc space-y-1 pl-5">{needs.map((x) => <li key={x.id}>{x.question}</li>)}</ul>
        </Stage>

        <Stage at={2} question="What evidence do we have, and how far do we trust it?" by={["App", "Person"]} goesIn="Security logs and anything people have told us" comesOut={`${c.events.length} log lines and ${c.reports.length} reports, each report with a grade`} open={<Link href="/reports" className={`text-sm ${link}`}>Open the reports in the app</Link>}>
          <p className="mb-2">A person grades each source. The letter is how reliable the source is, from A (best) to F. The number is how believable the information is, from 1 (best) to 6.</p>
          <ul className="divide-y divide-border">
            {c.reports.map((r) => (
              <li key={r.id} className="grid grid-cols-[32px_32px_minmax(0,1fr)] gap-2 py-1.5">
                <span className="font-mono text-muted">{r.id}</span>
                <span className={`font-mono ${"AB".includes(r.reliability) ? "text-accent" : "text-warning"}`}>{r.reliability}{r.credibility}</span>
                <span>{r.title}{r.repeats && <span className="text-muted"> (only repeats {r.repeats})</span>}</span>
              </li>
            ))}
          </ul>
        </Stage>

        <Stage at={3} question="What happened, and what comes first?" by={["App"]} goesIn={`${c.events.length} log lines`} comesOut={`One incident with priority ${attack.incident.score} of 100 and ${attack.incident.confidence.toLowerCase()} confidence`} open={step(attack, 1)}>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {funnel.map((f) => (
              <div key={f.label} className="flex flex-col-reverse rounded-lg border border-border p-3">
                <dt className="text-muted">{f.label}</dt><dd className="text-2xl font-semibold">{f.value}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-4 mb-2 font-medium">The attack, in order</h3>
          <ol className="space-y-1.5">
            {timeline.map((a) => (
              <li key={a.id} className="grid grid-cols-[48px_minmax(0,1fr)] gap-2">
                <span className="font-mono text-muted">{clock(a.events[0].time)}</span>
                <span>{a.title}. <span className="text-muted">{a.why}</span></span>
              </li>
            ))}
          </ol>
        </Stage>

        <Stage at={4} question="Is what people say true?" by={["AI", "App", "Person"]} goesIn="Two claims about where the attack came from" comesOut="One claim supported, one contradicted" open={step(rumour, 3)}>
          <p className="mb-3">The app&apos;s rules weigh the graded sources and give the verdict. The AI reads the same reports as a second opinion, and must quote them. The app found a real quote behind {quotes === checked.length ? `all ${quotes}` : `${quotes} of ${checked.length}`} of its findings in this case. The verdicts here do not depend on the AI. In the live app, a person decides whether to use what it says.</p>
          <div className="grid gap-4 xl:grid-cols-2">
            {[rumour, attack].map(({ check, onClaim, incident }) => {
              const ids = (stance: string) => check.evidence.filter((e) => e.stance === stance).map((e) => e.report.id);
              return (
                <div key={check.claim} className="rounded-lg border border-border p-3">
                  <p className="mb-2 font-medium">“{check.claim}”</p>
                  <VerdictTag verdict={check.verdict} />
                  <p className="mt-2">For: {list(ids("supports")) || "none"}. Against: {list(ids("contradicts")) || "none"}.</p>
                  {incident === rumour.incident && <p className="mt-1">S5 only repeats S4, so they count as one weak source. S6 is the company&apos;s own list of its computers.</p>}
                  <h4 className="mt-3 text-muted">The AI&apos;s second opinion</h4>
                  <AiReading findings={onClaim} />
                </div>
              );
            })}
          </div>
        </Stage>

        <Stage at={5} question="Which explanation fits best?" by={["App", "AI"]} goesIn="The timeline and the checked claims" comesOut={attack.compared.best ? attack.compared.best.title : "Not settled"} open={step(attack, 4)}>
          <p className="mb-2">The app compares four explanations. The best one has the least evidence against it, so a story cannot win by being repeated.</p>
          <table className="w-full text-left">
            <thead className="text-muted"><tr><th scope="col" className="py-1.5 pr-3 font-medium">Explanation</th><th scope="col" className="py-1.5 font-medium">Evidence against it</th></tr></thead>
            <tbody>
              {attack.compared.ranked.map((e) => {
                const against = attack.compared.clues.filter((x) => x.ratings[e.id] === "against").length;
                return (
                  <tr key={e.id} className="border-t border-border">
                    <th scope="row" className={`py-1.5 pr-3 ${e.id === attack.compared.best?.id ? "font-medium text-accent" : "font-normal"}`}>{e.title}</th>
                    <td className="py-1.5">{against ? plural(against, "piece") : "None"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <h3 className="mt-4 mb-1 font-medium">The AI&apos;s own reading of the logs</h3>
          <ul className="space-y-2">
            {[{ name: "The attack", x: attack }, { name: "The transfer to the backup server", x: rumour }].map(({ name, x }) => (
              <li key={name} className="border-l-2 border-lav pl-3"><p>{name}: <strong>{AI_VERDICT[x.log.verdict]}</strong></p><p className="text-muted">{x.log.reason}</p></li>
            ))}
          </ul>
        </Stage>

        <Stage at={6} question="What do we tell the people in charge?" by={["App", "Person"]} goesIn="The questions from stage 1 and everything found since" comesOut={`${needs.length - open.length} questions answered, ${open.length} still open`} open={step(attack, 5, "Open the full report in the app")}>
          <p className="mb-3 text-base">{c.answer}</p>
          <ul className="divide-y divide-border">
            {needs.map((x) => (
              <li key={x.id} className="py-2">
                <p className="flex flex-wrap justify-between gap-x-3"><span className="font-medium">{x.question}</span><span className={STATUS[x.status]}>{x.status}</span></p>
                <p className="text-muted">{x.found}</p>
              </li>
            ))}
          </ul>
        </Stage>

        <Stage at={7} question="What is safe to do?" by={["App", "Person"]} goesIn="The report and the response options" comesOut={`${c.decisions.length} responses approved, 1 on hold`} open={step(attack, 5)}>
          <p className="mb-2">The app suggests each response and says what it would do. The approvals are our example of what a person might decide, in order. Nothing was changed on a real system.</p>
          <ol className="divide-y divide-border">
            {c.decisions.map(({ action, reason }, i) => (
              <li key={action.id} className="grid grid-cols-[24px_minmax(0,1fr)] gap-2 py-2">
                <span className="font-mono text-muted">{i + 1}</span>
                <div>
                  <p className="flex flex-wrap justify-between gap-x-3"><span className="font-medium">{action.title}</span><span className="text-accent">Approved</span></p>
                  <p>{reason}</p>
                  <p className="text-muted">Effect: {action.effect}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-2 rounded-lg border border-warning p-3">
            <p className="flex flex-wrap justify-between gap-x-3"><span className="font-medium">{held.title}</span><span className="text-warning">On hold</span></p>
            <p>{held.held}</p>
            <p className="text-muted">Effect: {held.effect}</p>
          </div>
        </Stage>
      </ol>

      <Panel title="Back to stage 1: what is still open">
        <p className="mb-2 text-sm">The response is agreed, but the case is not closed. These become the next questions.</p>
        <ul className="divide-y divide-border text-sm">
          {open.map((x) => <li key={x.id} className="grid gap-x-4 py-2 md:grid-cols-2"><span className="font-medium">{x.question}</span><span>{x.next}</span></li>)}
        </ul>
      </Panel>

      <Panel title="How this helps a security team">
        <ul className="divide-y divide-border text-sm">
          {solved.map(([problem, done, at]) => (
            <li key={problem} className="grid gap-x-4 py-2 md:grid-cols-[260px_minmax(0,1fr)_70px]">
              <span className="font-medium">{problem}</span><span>{done}</span><a href={`#stage-${at}`} className={link}>Stage {at}</a>
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t border-border pt-3 text-sm text-muted">We asked the AI ({c.model}) on {c.date} with the app&apos;s own prompt, and show its answers unchanged. In the live app, a person copies the prompt to an AI and pastes the answer back.</p>
      </Panel>
    </div>
  );
}
