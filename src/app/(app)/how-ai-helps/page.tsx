import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/shell/page-title";
import { TriageAnimation } from "@/components/triage-animation";
import { link, Panel } from "@/components/ui";
import evidence from "@/data/evidence.json";
import papers from "@/data/papers.json";
import { cases, DESIGNS, model, reached } from "@/lib/second-test";

export const metadata: Metadata = { title: "How AI helps" };

const { hard } = evidence.arms;
const results = DESIGNS.map((d) => ({ ...d, score: reached(d.route) }));
const [rules, , , ours] = results;
const missed = cases.filter((c) => c.attack && ours.route(c) === "low");
const pct = (a: number, b: number) => `${Math.round((a / b) * 100)}%`;

type Basis = "Tested" | "Research" | "Built" | "Not solved";
const BASIS: Record<Basis, string> = { Tested: "border-accent text-accent", Research: "border-lav text-lav", Built: "border-border text-foreground", "Not solved": "border-warning text-warning" };
const QUESTIONS: [question: string, answer: string, basis: Basis[]][] = [
  ["Where does AI help most?", `Reading what fixed rules cannot. With AI, attacks that reached a person rose from ${rules.score.attacks} to ${ours.score.attacks} of ${ours.score.ofAttacks}.`, ["Tested"]],
  ["How should it explain itself?", "It copies the exact words from the log. Code checks that they are really there.", ["Built", "Research"]],
  ["When should a person step in?", "When a rule fires, when the AI shows proof, or when the AI is unsure.", ["Tested", "Built"]],
  ["How do we avoid too many false alarms?", `${ours.score.normal} of ${ours.score.ofNormal} normal cases were sent to a person. The app also groups related alerts into one incident.`, ["Tested"]],
  ["How should doubt be shown?", "In plain words: “I cannot tell”, with what is missing. It also changes who looks at the case.", ["Built", "Research"]],
  ["How can it help during an attack?", "It lists what is known, what is not, and which responses are safe. A block that relies on a false report is put on hold.", ["Built"]],
  ["Where must a person decide?", "Blocking an address, cutting off a computer, or closing a case. The app never does these by itself.", ["Built", "Research"]],
  ["Does it lead to better decisions?", "It finds more attacks in our tests. We have not yet tested it with working analysts.", ["Not solved"]],
  ["Can it warn about attacks through suppliers?", "Not yet. The app lists known weaknesses, but it does not watch software suppliers.", ["Not solved"]],
];

export default function HowAiHelps() {
  return (
    <>
      <PageTitle title="AI can raise the alarm, but never switch it off">When the AI is unsure, a person checks. That is our answer to how AI should help find and handle cyber attacks.</PageTitle>
      <div className="space-y-5">
        <Panel title={`Watch ${cases.length} real log samples being sorted`}><TriageAnimation /></Panel>

        <Panel title="Four designs, tested on the same cases">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm tabular-nums [overflow-wrap:normal]">
              <thead className="text-muted"><tr>{["Design", "Attacks that reach a person", "Normal cases that do"].map((h) => <th key={h} scope="col" className="py-2 pr-3 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {results.map(({ id, name, what, score }) => (
                  <tr key={id} className={`border-t border-border align-top ${id === "ours" ? "font-semibold" : ""}`}>
                    <th scope="row" className="py-2.5 pr-3 font-semibold">{name}<span className="block max-w-md font-normal text-muted">{what}</span></th>
                    <td className="py-2.5 pr-3">
                      {score.attacks} of {score.ofAttacks} ({pct(score.attacks, score.ofAttacks)})
                      <span aria-hidden="true" className="mt-1.5 block h-2 max-w-56 rounded-sm bg-border"><span className="block h-full rounded-sm bg-lav" style={{ width: pct(score.attacks, score.ofAttacks) }} /></span>
                    </td>
                    <td className="py-2.5 pr-3">{score.normal} of {score.ofNormal} ({pct(score.normal, score.ofNormal)})</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 max-w-3xl text-sm text-muted">
            We found this rule in our <Link className={link} href="/evidence">first test</Link>, where it raised the total from {hard.both} to {hard.both + hard.sentByDoubt} of {hard.attacks} attacks. That could have been luck, so we saved the rule in our code history and then tested it once on new attacks and a new computer. The table shows that second test.
          </p>
          <p className="mt-2 max-w-3xl text-sm text-muted">
            The attacks are from <a className={link} href="https://github.com/sbousseaden/EVTX-ATTACK-SAMPLES" target="_blank" rel="noreferrer">EVTX-ATTACK-SAMPLES</a> and the normal work is from <a className={link} href="https://github.com/NextronSystems/evtx-baseline" target="_blank" rel="noreferrer">Nextron&apos;s EVTX baseline</a>. The AI was {model}.
          </p>
        </Panel>

        <Panel title="Try it in the app">
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            <li>Open <Link className={link} href="/incidents">Incidents</Link> and go to “What the rules passed over” at the bottom.</li>
            <li>Turn on “Let the AI watch this log”. From then on it reads each new log line that no rule matched, by itself.</li>
            <li>Press “Add a real attack our rules miss”. The AI reads it, our code checks its quote, and a case appears for a person.</li>
            <li>If no AI is connected, copy the prompt to any AI and paste its answer back.</li>
          </ol>
        </Panel>

        <Panel title="The questions this answers">
          <ul className="divide-y divide-border">
            {QUESTIONS.map(([q, a, basis]) => (
              <li key={q} className="grid gap-x-5 gap-y-1 py-3 text-sm first:pt-0 last:pb-0 md:grid-cols-[230px_minmax(0,1fr)_auto]">
                <h3 className="font-semibold">{q}</h3>
                <p>{a}</p>
                <p className="flex gap-1.5 text-xs md:justify-end">{basis.map((b) => <span key={b} className={`h-fit rounded border px-2 py-0.5 ${BASIS[b]}`}>{b}</span>)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">The questions come from the <a className={link} href="https://www.ncsc.gov.uk/collection/problem-book/ai-cyber/ai3-ai-strengthen-threat-detection-response">NCSC research problem book</a>, in our own words.</p>
        </Panel>

        <Panel title="What the research says">
          <ul className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
            {papers.map((p) => (
              <li key={p.url} className="text-sm">
                <a className={link} href={p.url} target="_blank" rel="noreferrer">{p.title}</a> <span className="text-muted">{p.by}</span>
                <p className="mt-1">{p.found}</p>
                <p className="mt-1 border-l-2 border-lav pl-3 font-medium">{p.used}</p>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-muted">Most of the 2025 and 2026 papers are early versions that may not have been checked by other scientists yet. We did not find a paper that tests our exact rule.</p>
        </Panel>

        <div className="grid items-start gap-5 lg:grid-cols-2">
          <Panel title="What this does not prove">
            <ul className="list-disc space-y-2 pl-5 text-sm">
              <li>The attacks are lab recordings, and half of our cases are attacks. In a real company attacks are rare, so most cases sent to a person would be normal work.</li>
              <li>The normal cases come from one computer, over about one day.</li>
              <li>In this test the AI also flagged or doubted every attack that the rules found. We keep the rules because they give the same answer every time and work without an AI.</li>
              <li>The AI may have seen these public recordings before. We hid tool, computer and user names to reduce that.</li>
              <li>The app uses the same sorting rule as this test, but asks the AI in slightly different words. We have not repeated the full test through the app.</li>
            </ul>
          </Panel>
          <Panel title={`The ${missed.length} attacks we missed`}>
            <p className="text-sm">The AI called these harmless and no rule fired. They stay open at low priority. Most left only a few ordinary program starts, so finding them needs other kinds of log.</p>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-muted hover:text-foreground">See them all</summary>
              <ul className="mt-2 space-y-2">{missed.map((c) => <li key={c.id}><span className="font-mono text-xs break-all">{c.name}</span><span className="block text-muted">{c.reason}</span></li>)}</ul>
            </details>
          </Panel>
        </div>
      </div>
    </>
  );
}
