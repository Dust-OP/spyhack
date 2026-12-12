"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CHALLENGES, type Agent, type Challenge, type Change, type EvidenceRow, type Hypothesis, type ReadingRow, type Run, type Solution, type Source } from "@/lib/agent/types";
import type { Provider } from "@/lib/agent/providers";
import { Fold } from "./fold";
import { button, field, link, Panel, primary, VerdictTag } from "./ui";

type Listed = Pick<Agent, "id" | "name" | "objective" | "challenge" | "status" | "every_minutes" | "ai" | "sample" | "next_run_at">;
type Detail = { agent: Agent & { logLines: number }; runs: Run[]; sources: Source[]; evidence: EvidenceRow[]; hypotheses: Hypothesis[]; readings: ReadingRow[]; solutions: Solution[]; changes: Change[] };

const EVERY: Record<number, string> = { 15: "every 15 minutes", 60: "every hour", 360: "every 6 hours", 1440: "every day" };
const STATUS = { active: "Active", paused: "Paused", stopped: "Stopped" };
const STATE = { ready: "Ready for a decision", held: "On hold", withdrawn: "Withdrawn" };
const STATE_COLOUR = { ready: "text-accent", held: "text-warning", withdrawn: "text-muted" };
const time = (t: string) => new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const count = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

async function call<T>(url: string, body?: object): Promise<T & { problem?: string; status: number }> {
  try {
    const reply = await fetch(url, body && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return { ...(await reply.json()), status: reply.status };
  } catch {
    return { problem: "The app could not be reached. Check your connection.", status: 0 } as T & { problem: string; status: number };
  }
}

export function Agents() {
  const [list, setList] = useState<{ agents: Listed[]; providers: Provider[] } | null>(null);
  const [problem, setProblem] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    const reply = await call<{ agents: Listed[]; providers: Provider[] }>("/api/agents");
    setNeedsLogin(reply.status === 401);
    setProblem(reply.problem ?? "");
    if (reply.problem) return;
    setList(reply);
    setOpen((now) => now ?? reply.agents[0]?.id ?? null); // Stays on the same agent when the order changes.
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from our own API when the page opens
  useEffect(() => { void load(); }, [load]);

  if (problem) return <Panel title={needsLogin ? "Log in first" : "Agents could not be loaded"}><p className="mb-3 text-sm">{problem}</p>{needsLogin ? <a className={primary} href="/login">Log in</a> : <button className={button} onClick={load}>Try again</button>}</Panel>;
  if (!list) return <p className="text-sm text-muted">Loading your agents…</p>;
  const chosen = list.agents.find((a) => a.id === open) ?? list.agents[0];
  const showForm = adding || !list.agents.length;

  return (
    <div className="space-y-5">
      {list.agents.length > 0 && (
        <nav aria-label="Your agents" className="flex flex-wrap gap-2">
          {list.agents.map((a) => (
            <button key={a.id} aria-pressed={!showForm && a.id === chosen?.id} className={`${button} text-left`} onClick={() => { setOpen(a.id); setAdding(false); }}>
              <span className="block font-medium">{a.name}</span><span className="text-muted">{STATUS[a.status]}</span>
            </button>
          ))}
          <button className={button} aria-pressed={showForm} onClick={() => setAdding(true)}>New agent</button>
        </nav>
      )}
      {showForm
        ? <NewAgent providers={list.providers} onCancel={list.agents.length ? () => setAdding(false) : undefined} onDone={async (id) => { await load(); setOpen(id); setAdding(false); }} />
        : chosen && <AgentView key={chosen.id} id={chosen.id} providers={list.providers} onChange={load} />}
    </div>
  );
}

function NewAgent({ providers, onDone, onCancel }: { providers: Provider[]; onDone: (id: string) => void; onCancel?: () => void }) {
  const [challenge, setChallenge] = useState<Challenge>("respond");
  const [sample, setSample] = useState(true);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    const reply = await call<{ id: string }>("/api/agents", { ...Object.fromEntries(form), challenge, sample: challenge === "respond" && sample });
    setBusy(false);
    if (reply.problem) setProblem(reply.problem); else onDone(reply.id);
  }

  return (
    <Panel title="New agent">
      <form onSubmit={submit} className="max-w-2xl space-y-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">What should it do?</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(CHALLENGES) as Challenge[]).map((c) => <button type="button" key={c} aria-pressed={challenge === c} className={button} onClick={() => setChallenge(c)}>{CHALLENGES[c].title}</button>)}
          </div>
        </fieldset>
        <label className="block text-sm font-medium">{challenge === "verify" ? "Claim to check" : "Question to answer"}
          <input key={challenge} name="objective" required minLength={8} maxLength={300} defaultValue={challenge === "verify" ? "" : CHALLENGES[challenge].hint} placeholder={CHALLENGES[challenge].hint} className={`${field} mt-1 block w-full`} />
        </label>
        {challenge === "respond" && (
          <>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={sample} onChange={(e) => setSample(e.target.checked)} />Use the made-up Northgate case. Its reports arrive over two runs.</label>
            {!sample && <label className="block text-sm font-medium">Log lines<textarea name="log" required rows={5} className={`${field} mt-1 block w-full font-mono`} /></label>}
          </>
        )}
        <div className="flex flex-wrap gap-4">
          <label className="text-sm font-medium">Run<select name="every" defaultValue="60" className={`${field} mt-1 block`}>{Object.entries(EVERY).map(([m, label]) => <option key={m} value={m}>{label}</option>)}</select></label>
          <label className="text-sm font-medium">Reads with<select name="ai" className={`${field} mt-1 block`}>{providers.map((p) => <option key={p.id} value={p.id}>{p.label} ({p.model})</option>)}<option value="rules">Written rules only, no AI</option></select></label>
        </div>
        {!providers.length && <p className="text-sm text-warning">No AI provider is set up on this server, so agents use written rules. They match words and do not understand meaning.</p>}
        {!(challenge === "respond" && sample) && <label className="block text-sm font-medium">Extra sites or feeds to watch (optional)<input name="feeds" placeholder="https://example.org/feed.xml" className={`${field} mt-1 block w-full`} /></label>}
        {problem && <p role="alert" className="text-sm text-critical">{problem}</p>}
        <div className="flex gap-2"><button className={primary} disabled={busy}>{busy ? "Starting…" : "Start agent"}</button>{onCancel && <button type="button" className={button} onClick={onCancel}>Cancel</button>}</div>
      </form>
    </Panel>
  );
}

function AgentView({ id, providers, onChange }: { id: string; providers: Provider[]; onChange: () => void }) {
  const [data, setData] = useState<Detail | null>(null);
  const [problem, setProblem] = useState("");
  const [opened, setOpened] = useState<string | null>("history");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const reply = await call<Detail>(`/api/agents/${id}`);
    if (reply.problem) setProblem(reply.problem); else setData(reply);
  }, [id]);
  const running = data?.runs[0]?.status === "running";
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from our own API, then keeps it fresh
  useEffect(() => { void load(); const t = setInterval(load, running || busy ? 1500 : 10_000); return () => clearInterval(t); }, [load, running, busy]);

  async function send(body: object) {
    setProblem("");
    setBusy(true);
    const reply = await call(`/api/agents/${id}`, body);
    if (reply.problem) setProblem(reply.problem);
    await new Promise((r) => setTimeout(r, 400)); // Gives a new run time to show up.
    await load();
    setBusy(false);
    onChange();
    return !reply.problem;
  }

  if (!data) return <p className="text-sm text-muted">{problem || "Loading…"}</p>;
  const { agent, runs, sources, evidence, hypotheses, readings, solutions, changes } = data;
  const last = runs.find((r) => r.status !== "running");
  const stopped = agent.status === "stopped";
  const ai = providers.find((p) => p.id === agent.ai);
  const toggle = (key: string) => ({ open: opened === key, onToggle: () => setOpened(opened === key ? null : key) });

  return (
    <div className="space-y-5">
      <Panel title={agent.objective} side={<span className="text-sm text-muted">{CHALLENGES[agent.challenge].title}</span>}>
        <p className="text-sm" aria-live="polite">
          <strong>{STATUS[agent.status]}</strong>
          {running ? `, working now: ${runs[0].step.toLowerCase()}…` : stopped ? ". Its record is kept." : agent.status === "active" ? `, runs ${EVERY[agent.every_minutes]}. Next due ${time(agent.next_run_at)}.` : ". It will not run until you activate it."}
        </p>
        <p className="mt-1 text-sm text-muted">{last ? `Last run: ${last.summary} Read by ${last.ai === "rules" ? "written rules" : last.ai}.` : `Reads with ${ai ? ai.label : "written rules"}.`}</p>
        {agent.sample && <p className="mt-1 text-sm text-warning">Northgate Logistics is made up. Details about known weaknesses are real.</p>}
        {!stopped && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button className={primary} disabled={running || busy} onClick={() => send({ do: "run" })}>Run now</button>
            {agent.status === "active" ? <button className={button} onClick={() => send({ do: "pause" })}>Pause</button> : <button className={button} onClick={() => send({ do: "activate" })}>Activate</button>}
            <button className={button} onClick={() => { if (confirm("Stop this agent for good? Its record is kept, but it cannot run again.")) void send({ do: "stop" }); }}>Stop</button>
          </div>
        )}
        {problem && <p role="alert" className="mt-3 text-sm text-critical">{problem}</p>}
      </Panel>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel title={`Hypotheses (${hypotheses.length})`}>
          {!hypotheses.length && <p className="text-sm text-muted">None yet.</p>}
          <ul className="space-y-4">
            {hypotheses.map((h) => {
              const used = readings.filter((r) => r.hypothesis === h.n);
              return (
                <li key={h.n} className="text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2"><span className="min-w-0 flex-1 font-medium"><span className="font-mono text-muted">H{h.n}</span> {h.statement}</span><VerdictTag verdict={h.verdict} /></div>
                  <p className="mt-1 text-muted">{h.note}{h.origin === "ai" && " Suggested by the AI."}</p>
                  {used.length > 0 && <details className="mt-1"><summary className="cursor-pointer text-muted">{count(used.length, "quote")}</summary><ul className="mt-1 space-y-1 border-l border-border pl-3">{used.map((r) => <li key={r.evidence}><span className="font-mono">S{r.evidence}</span> {r.stance}: “{r.quote}”</li>)}</ul></details>}
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title={`Possible solutions (${solutions.length})`} side={<span className="text-sm text-muted">Nothing is carried out by the app</span>}>
          {!solutions.length && <p className="text-sm text-muted">None yet.</p>}
          <ul className="space-y-4">
            {solutions.map((s) => (
              <li key={s.n} className="text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2"><span className="min-w-0 flex-1 font-medium"><span className="font-mono text-muted">A{s.n}</span> {s.title}</span><span className={STATE_COLOUR[s.state]}>{s.decision ? (s.decision === "approved" ? "Approved" : "Rejected") : STATE[s.state]}</span></div>
                <p className="mt-1 text-muted">{s.why} {s.effect}{s.sensitive && s.state !== "withdrawn" && " Needs a person's approval."}</p>
                {!stopped && s.state !== "withdrawn" && (
                  <div className="mt-2 flex gap-2">
                    {s.decision ? <button className={button} onClick={() => send({ do: "decide", solution: s.n, decision: null })}>Undo</button> : <>
                      {s.state === "ready" && <button className={button} onClick={() => send({ do: "decide", solution: s.n, decision: "approved" })}>Approve</button>}
                      <button className={button} onClick={() => send({ do: "decide", solution: s.n, decision: "rejected" })}>Reject</button></>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {!stopped && <AddToAgent onSend={(text, grade) => send({ do: "evidence", text, grade })} busy={busy} />}

      <Fold title="What changed and why" result={last ? `${count(runs.length, "run")}. ${last.summary}` : "No finished run yet."} {...toggle("history")}>
        <ol className="space-y-4">
          {runs.map((run) => {
            const mine = changes.filter((c) => c.run_id === run.id).reverse();
            return (
              <li key={run.id} className="rounded border border-border p-4 text-sm">
                <p><strong>{time(run.started_at)}</strong> · {run.cause === "person" ? "Started by a person" : "Started by the schedule"} · {run.status === "running" ? `${run.step}…` : run.summary}</p>
                {run.queries.length > 0 && <p className="mt-1 text-muted">Searched for: {run.queries.join("; ")}</p>}
                <Changes rows={mine} />
              </li>
            );
          })}
          {changes.some((c) => !c.run_id) && <li className="rounded border border-border p-4 text-sm"><strong>Done by a person</strong><Changes rows={changes.filter((c) => !c.run_id)} times /></li>}
        </ol>
      </Fold>
      <Fold title="Evidence" result={count(evidence.length, "report")} {...toggle("evidence")}>
        <ul className="space-y-3 text-sm">
          {evidence.map((e) => <li key={e.n}><span className="font-mono text-muted">S{e.n}</span> {e.url ? <a className={link} href={e.url} target="_blank" rel="noreferrer">{e.title}</a> : <strong>{e.title}</strong>} <span className="text-muted">· {e.source} · graded {e.reliability}{e.credibility}{e.repeats ? ` · repeats S${e.repeats}` : ""}</span><p className="mt-0.5 line-clamp-2 text-muted">{e.body}</p></li>)}
        </ul>
      </Fold>
      <Fold title="Sources" result={`${count(sources.length, "source")}, ${sources.filter((s) => s.problem).length} with a problem last time`} {...toggle("sources")}>
        <ul className="space-y-2 text-sm">
          {sources.map((s) => <li key={s.key}><strong>{s.title}</strong> · grade {s.reliability} <span className="text-muted">· {s.why}. Found by: {s.found_by}.</span>{s.problem && <span className="text-warning"> {s.problem}</span>}</li>)}
        </ul>
      </Fold>
      <Fold title="Briefing" result="A short report with a source after each statement" {...toggle("briefing")}>
        <pre className="text-sm whitespace-pre-wrap">{agent.briefing || "It is written at the end of the first run."}</pre>
      </Fold>
    </div>
  );
}

function Changes({ rows, times }: { rows: Change[]; times?: boolean }) {
  const main = rows.filter((c) => c.kind !== "source" && c.kind !== "evidence");
  const rest = rows.filter((c) => c.kind === "source" || c.kind === "evidence");
  const line = (c: Change) => <li key={c.id}><span className="font-mono text-muted">{c.item}</span> {c.what}{times && <span className="text-muted"> · {time(c.at)}</span>}{c.why && <span className="block text-muted">{c.why}</span>}</li>;
  return (
    <>
      {main.length > 0 && <ul className="mt-3 space-y-2">{main.map(line)}</ul>}
      {rest.length > 0 && <details className="mt-3" open={!main.length}><summary className="cursor-pointer text-muted">{count(rest.filter((c) => c.kind === "evidence").length, "new report")}, {count(rest.filter((c) => c.kind === "source").length, "new source")}</summary><ul className="mt-2 space-y-2">{rest.map(line)}</ul></details>}
    </>
  );
}

function AddToAgent({ onSend, busy }: { onSend: (text: string, grade: string) => Promise<boolean>; busy: boolean }) {
  const [text, setText] = useState("");
  const [grade, setGrade] = useState("F");
  return (
    <Panel title="Give it new evidence">
      <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await onSend(text, grade)) setText(""); }}>
        <textarea aria-label="A web link or text" placeholder="Paste a web link or some text" required rows={2} value={text} onChange={(e) => setText(e.target.value)} className={`${field} block w-full`} />
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm">How reliable is the source? <select value={grade} onChange={(e) => setGrade(e.target.value)} className={`${field} ml-1`}><option value="A">A, completely</option><option value="B">B, usually</option><option value="C">C, fairly</option><option value="D">D, not usually</option><option value="E">E, unreliable</option><option value="F">F, cannot judge</option></select></label>
          <button className={button} disabled={busy}>Add and check everything again</button>
        </div>
      </form>
    </Panel>
  );
}
