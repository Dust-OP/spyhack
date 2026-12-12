"use client";

import { useState } from "react";
import { reportsAbout, type Incident } from "@/lib/detect";
import type { Draft } from "@/lib/import";
import { INTAKE_FILES, sort, sortFile, withSuggestedGrade, type Intake } from "@/lib/intake";
import { sampleLog, splitCase } from "@/lib/case";
import { addLogLines, removeLogLines, setLog, useCase } from "@/lib/use-case";
import { addReports, removeReports, resetReports, useReports } from "@/lib/use-reports";
import { button, field, primary } from "./ui";

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const LINKS = 5;

async function readLink(url: string): Promise<{ drafts: Draft[]; problem?: string }> {
  try {
    const reply = await fetch("/api/link", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url }) });
    return await reply.json();
  } catch {
    return { drafts: [], problem: "The page could not be read. Check your connection." };
  }
}

type Done = { message: string; problems: string[]; undo?: () => void };

/** One box for every kind of evidence. It is added straight away, and one button takes it back. */
export function AddEvidence({ incident }: { incident?: Incident }) {
  const { log, watch } = useCase();
  const { reports, edited } = useReports();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  async function add(parts: Intake[]) {
    const drafts = parts.flatMap((p) => p.drafts), problems = parts.flatMap((p) => p.problems);
    const links = parts.flatMap((p) => p.links);
    if (links.length > LINKS) problems.push(`Only the first ${LINKS} links were opened.`);
    const pages = await Promise.all(links.slice(0, LINKS).map(readLink));
    pages.forEach((page, i) => {
      drafts.push(...page.drafts);
      if (page.problem) problems.push(`${links[i]}: ${page.problem}`);
    });

    const graded = drafts.map(withSuggestedGrade);
    const ids = graded.length ? addReports(graded) : [];
    const lines = parts.flatMap((p) => p.logLines);
    const fresh = addLogLines(lines);
    if (lines.length && !fresh.length) problems.push("These log lines were already here.");

    const added = [ids.length && count(ids.length, "report"), fresh.length && count(fresh.length, "log line")].filter(Boolean).join(" and ");
    const about = incident ? reportsAbout(incident, graded.map((d, i) => ({ ...d, id: ids[i] }))).length : 0;
    const notes = [
      incident && ids.length > 0 && (about ? `${about === ids.length ? (about === 1 ? "It mentions" : "All mention") : about === 1 ? "1 mentions" : `${about} mention`} this incident.` : "None of it mentions this incident."),
      graded.some((d, i) => d !== drafts[i]) && "Official websites start at grade B3.",
      graded.some((d) => d.reliability === "F") && "A report without a grade counts for almost nothing until you grade it.",
    ].filter(Boolean);
    setDone({
      message: added ? `Added ${added}. ${notes.join(" ")}` : "Nothing was added.",
      problems,
      undo: added ? () => { removeReports(ids); removeLogLines(fresh); setDone({ message: "Taken back.", problems: [] }); } : undefined,
    });
    return !!added;
  }

  async function run(parts: Promise<Intake[]>, then?: () => void) {
    setBusy(true);
    setDone(null);
    try { if (await add(await parts)) then?.(); } finally { setBusy(false); }
  }
  const files = (list: FileList | null) => { if (list?.length && !busy) void run(Promise.all([...list].map(sortFile))); };

  // The sample can be set aside, so people can use the app on a case of their own.
  const { samples, sampleLines, hasSample, hasOwn } = splitCase(log, reports);
  function switchCase() {
    if (hasSample) {
      const before = reports;
      removeReports(samples.map((r) => r.id));
      removeLogLines(sampleLines);
      setDone({ message: "The made-up case is cleared. Add your own evidence above.", problems: [], undo: () => { resetReports(edited ? before : undefined); setLog(log); setDone({ message: "The made-up case is back.", problems: [] }); } });
    } else if (!hasOwn || window.confirm("This removes the evidence you added. Go back to the made-up case?")) {
      resetReports();
      setLog(sampleLog);
      setDone({ message: "The made-up case is back.", problems: [] });
    }
  }

  return (
    <section
      aria-label="Add evidence"
      className={`rounded-[15px] border border-dashed bg-panel p-4 ${over ? "border-accent" : "border-border"}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); files(e.dataTransfer.files); }}
    >
      <form className="flex flex-col gap-2 sm:flex-row sm:items-start" onSubmit={(e) => { e.preventDefault(); if (text.trim() && !busy) void run(Promise.resolve([sort(text)]), () => setText("")); }}>
        <textarea
          aria-label="Paste a link, a report or log lines" rows={text.includes("\n") ? 5 : 1} value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !text.includes("\n")) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
          className={`${field} min-w-0 flex-1 resize-none`} placeholder="Paste a link, report or log lines"
        />
        <div className="flex gap-2">
          <button className={`${primary} disabled:cursor-not-allowed disabled:opacity-50`} disabled={!text.trim() || busy}>{busy ? "Reading…" : "Add evidence"}</button>
          <label className={`${button} focus-within:outline-2 focus-within:outline-accent`}>
            Choose files
            <input type="file" multiple disabled={busy} accept={INTAKE_FILES} className="sr-only" onChange={(e) => { files(e.target.files); e.target.value = ""; }} />
          </label>
        </div>
      </form>
      <div role="status" className="text-sm">
        {done && <p className="mt-2">{done.message} {done.undo && <button className="cursor-pointer underline underline-offset-2 hover:text-accent" onClick={done.undo}>Undo</button>}</p>}
        {done?.problems.map((p) => <p key={p} className="mt-1 text-warning">{p}</p>)}
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-x-6 gap-y-1 text-xs text-muted">
        <p>Or drop files here: PDF, email, text, CSV, JSON or log. Put --- between separate reports. {watch.on ? "Files stay in your browser, but the AI gets the log lines that no rule matched." : "Files stay in your browser."} Links are opened by our server.</p>
        <button className="cursor-pointer underline underline-offset-2 hover:text-accent" disabled={busy} onClick={switchCase}>{hasSample ? "Use your own case instead" : "Go back to the made-up case"}</button>
      </div>
    </section>
  );
}
