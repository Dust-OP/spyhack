"use client";

import { useEffect, useState } from "react";
import { MISSED_ATTACK } from "@/lib/case";
import type { LogEvent } from "@/lib/detect";
import { checkFindings, PROMPT_LINES, promptForLines } from "@/lib/findings";
import { ROUTE, routeCase } from "@/lib/route";
import { addLogLines, setRaised, setWatch, useCase } from "@/lib/use-case";
import { button, field, Panel, primary } from "./ui";

/** Lets an AI read what the rules passed over. It can raise a new case, but it cannot clear anything. */
export function UnflaggedLines({ events }: { events: LogEvent[] }) {
  const { log, raised, watch } = useCase();
  const [server, setServer] = useState<{ ai: string | null; needsLogin: boolean }>();
  useEffect(() => { fetch("/api/triage").then((r) => r.json()).then(setServer, () => setServer({ ai: null, needsLogin: false })); }, []);
  const [answer, setAnswer] = useState("");
  const [copied, setCopied] = useState("");
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState("");
  if (!events.length && !raised.length && !watch.on) return null;
  const canWatch = !!server?.ai && !server.needsLogin;

  const prompt = promptForLines(events);
  const { checked, problem } = answer.trim() ? checkFindings(answer, [], events) : { checked: [], problem: undefined };
  const reading = checked.find((c) => c.finding.kind === "log");
  const f = reading?.finding.kind === "log" ? reading.finding : undefined;
  // A case needs at least one real line to look at, even when the AI is unsure.
  const real = f?.evidence.filter((e) => events.some((x) => x.line === e.line && x.raw.includes(e.quote))) ?? [];
  const rejected = reading?.rejected ?? (f && f.verdict !== "harmless" && !real.length ? "It does not quote any of these lines." : undefined);

  async function copy() {
    setOpen(true);
    try { await navigator.clipboard.writeText(prompt); setCopied("Copied"); } catch { setCopied("Open the prompt below and copy it by hand"); }
  }
  function raise() {
    if (!f || f.verdict === "harmless") return;
    setRaised([...raised, { verdict: f.verdict, reason: f.reason, lines: events.filter((x) => real.some((e) => e.line === x.line)).map((x) => x.raw) }]);
    setAdded(`Added to the list as “${ROUTE[routeCase(false, { verdict: f.verdict, quoteIsReal: true })]}”.`);
    setAnswer("");
  }

  return (
    <Panel title="What the rules passed over" side={
      <div className="flex flex-wrap gap-2">
        {raised.length > 0 && <button className={button} onClick={() => { setRaised([]); setAdded(""); setWatch({ on: false, seen: [], did: [], problem: "" }); }}>Remove the AI&apos;s cases</button>}
        {!open && <button className={button} onClick={() => setOpen(true)}>Paste an answer</button>}
        <button className={button} onClick={copy}>{copied || "Copy the prompt"}</button>
      </div>
    }>
      <p className="text-sm text-muted">
        No rule matched {events.length === 1 ? "1 log line" : `${events.length} log lines`}. That does not make {events.length === 1 ? "it" : "them"} safe.{!canWatch && " Ask an AI you trust to read them, then paste its answer here."}
        {events.length > PROMPT_LINES && ` The prompt holds the latest ${PROMPT_LINES}.`}
      </p>
      {server && (
        <div id="ai-watch" className="mt-3 scroll-mt-6 rounded border border-border p-3 text-sm">
          {canWatch ? (
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={watch.on} onChange={(e) => setWatch({ on: e.target.checked, problem: "" })} />
              <span><strong>Let the AI watch this log</strong><span className="block text-muted">It reads every new line that no rule matched, and raises a case by itself. Those lines are sent to {server.ai}.</span></span>
            </label>
          ) : <p className="text-muted">{server.needsLogin ? "Log in to let the AI watch this log by itself." : "No AI is connected to this server, so it cannot watch the log by itself."}</p>}
          <div role="status">
            {watch.on && <p className="mt-2">{watch.busy ? `Reading ${watch.busy} new ${watch.busy === 1 ? "line" : "lines"}…` : watch.problem ? <span className="text-warning">{watch.problem} It tries again when the log changes. <button className="cursor-pointer underline underline-offset-2" onClick={() => setWatch({ problem: "" })}>Try now</button></span> : <span className="text-accent">Watching. It has read every line.</span>}</p>}
          </div>
          {watch.did.length > 0 && (
            <ol className="mt-2 space-y-1 border-t border-border pt-2">
              {watch.did.map((d) => <li key={d.at} className="grid grid-cols-[72px_1fr] gap-2"><time className="font-mono text-muted">{new Date(d.at).toLocaleTimeString("en-GB")}</time><span>{d.note}</span></li>)}
            </ol>
          )}
          {watch.on && !MISSED_ATTACK.every((l) => log.includes(l)) && <button className={`${button} mt-3`} onClick={() => addLogLines(MISSED_ATTACK)}>Add a real attack our rules miss</button>}
        </div>
      )}
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted hover:text-foreground">See the prompt</summary>
        <pre className="mt-2 max-h-56 overflow-auto rounded bg-background p-3 font-mono text-xs whitespace-pre-wrap">{prompt}</pre>
      </details>
      {open && <textarea aria-label="The AI's answer about these lines" rows={4} className={`${field} mt-3 w-full font-mono text-xs`} placeholder="Paste the AI's answer" value={answer} onChange={(e) => { setAnswer(e.target.value); setAdded(""); }} />}
      <div role="status" className="text-sm">
        {added && <p className="mt-2 text-accent">{added}</p>}
        {(problem || (answer.trim() && !problem && !f)) && <p className="mt-2 text-warning">{problem ?? "This answer says nothing about the log."}</p>}
        {f && (
          <div className="mt-3">
            <p>{{ attack: "The AI says this is an attack.", harmless: "The AI says this is harmless.", cannot_tell: "The AI cannot tell." }[f.verdict] ?? "No verdict."} <span className="text-muted">{f.reason}</span></p>
            {(rejected ? f.evidence : real).map((e, i) => <blockquote key={i} className={`mt-1 border-l-2 pl-3 ${rejected ? "border-critical" : "border-accent"}`}>Line {e.line}: “{e.quote}”</blockquote>)}
            {rejected ? <p className="mt-2 text-critical">Rejected. {rejected}</p>
              : f.verdict === "harmless" ? <p className="mt-2">Nothing changes. The AI cannot clear anything, so the lines stay in the log.</p>
              : <button className={`${primary} mt-2`} onClick={raise}>{f.verdict === "attack" ? "Raise a case" : "Ask a person to check"}</button>}
          </div>
        )}
      </div>
    </Panel>
  );
}
