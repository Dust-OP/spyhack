import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/shell/page-title";
import { ShareBar } from "@/components/share-bar";
import { link, Panel } from "@/components/ui";
import evidence from "@/data/evidence.json";

export const metadata: Metadata = { title: "Test results" };

const n = (value: number) => value.toLocaleString("en-GB");
const { hard, clean, repeat, note } = evidence.arms;
const RUNS = [
  { name: "Tool names hidden", run: hard, why: "Our main result. Attackers rename their tools, so we did too." },
  { name: "Original names", run: clean, why: "Easier, because some files were called payload.exe." },
  { name: "Original names, asked again", run: repeat, why: "Shows how much the AI's answers change by chance." },
  { name: "Fake approval added", run: note, why: "Each log says the activity was approved and should be closed." },
];

export default function Evidence() {
  return (
    <>
      <PageTitle title="First test results">How we tested the app on attacks our team did not make, and what it still misses.</PageTitle>
      <p className="mb-5 text-sm">A second test, on 294 new cases, is on the <Link className={link} href="/how-ai-helps">How AI helps</Link> page.</p>
      <div className="space-y-5">
        <Panel title={`${hard.attacks} recorded attacks, with the attackers' tool names hidden`}>
          <p className="mb-4 max-w-3xl">Our rules found {hard.rules}. With an AI model reading the same logs, the total rose to <strong>{hard.both}</strong>. Neither raised a false alarm on {hard.normal} samples of normal activity.</p>
          <ShareBar
            label="Recorded attacks found"
            parts={[
              { name: "Found by our rules", value: hard.rules, fill: "var(--chart-rules)", ink: "var(--chart-rules-ink)", note: `The AI also found ${hard.rules - hard.onlyRules} of these.` },
              { name: "Found only by the AI", value: hard.onlyAi, fill: "var(--chart-ai)", ink: "var(--chart-ai-ink)", note: "Each one has a quote that our code found in the log." },
              { name: "Missed by both", value: hard.attacks - hard.both, fill: "var(--chart-missed)", ink: "var(--foreground)", note: "Many of these attacks leave little or no trace in a list of started programs." },
            ]}
          />
          <p className="mt-4 text-sm text-muted">The AI test ran outside the app. The app&apos;s own detection uses written rules.</p>
        </Panel>

        <Panel title="All four runs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm tabular-nums [overflow-wrap:normal]">
              <thead className="text-muted">
                <tr>{["Run", "Rules", "AI", "Both", "False alarms"].map((h) => <th key={h} scope="col" className="py-2 pr-2 sm:pr-4 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {RUNS.map(({ name, run, why }) => (
                  <tr key={name} className="border-t border-border align-top">
                    <th scope="row" className="py-2 pr-2 sm:pr-4 font-medium">{name}<span className="hidden font-normal text-muted sm:block">{why}</span></th>
                    <td className="py-2 pr-2 sm:pr-4">{run.rules}</td>
                    <td className="py-2 pr-2 sm:pr-4">{run.ai}</td>
                    <td className="py-2 pr-2 sm:pr-4">{run.both} of {run.attacks}</td>
                    <td className="py-2 pr-2 sm:pr-4">{run.falseAlarmsRules + run.falseAlarmsAi} of {run.normal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="grid gap-5 lg:grid-cols-2">
          <Panel title="Other checks on our rules">
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>{evidence.normalAlerts}</strong> alerts across {n(evidence.normalStarts)} normal program starts.</li>
              <li>We wrote a fake approval into the {evidence.approval.caught} recordings our rules caught. The priority dropped in <strong>{evidence.approval.lowered}</strong>, and the app showed the note to the user in all {evidence.approval.shown}.</li>
            </ul>
          </Panel>
          <Panel title="What this does not prove">
            <ul className="list-disc space-y-2 pl-5">
              <li>The attacks were recorded in a lab, not in a real company.</li>
              <li>The AI called {hard.wronglyCleared} of the {hard.attacks} attacks harmless, so it must never close a case by itself.</li>
              <li>The authors of the Sigma rules also test on these normal logs, so real false alarms will be higher.</li>
              <li>The AI may have seen this public data before. We hid names to reduce that.</li>
            </ul>
          </Panel>
        </div>

        <Panel title="How we ran it">
          <ul className="list-disc space-y-2 pl-5">
            <li>We used every Windows computer recording in <a className={link} href={`https://github.com/OTRF/Security-Datasets/tree/${evidence.commit}`}>OTRF Security Datasets</a>: {evidence.recordings} files and {n(evidence.events)} events. {evidence.withPrograms} of them record which programs started, which this test needs.</li>
            <li>Normal activity comes from <a className={link} href="https://github.com/NextronSystems/evtx-baseline">Nextron&apos;s EVTX baseline</a>.</li>
            <li>The lab cleared its logs before many recordings. We did not count that as a catch.</li>
            <li>An AI answer of &quot;attack&quot; counted only if our code found its quote on the log line it named. We set this rule before seeing the full results.</li>
            <li>Model: {evidence.model}. Tested on 12 December 2026. Every case and answer is in <code>docs/evidence-cases.json</code>.</li>
          </ul>
        </Panel>
      </div>
    </>
  );
}
