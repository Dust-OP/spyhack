"use client";

import { useState } from "react";
import { readReports, type Draft } from "@/lib/import";
import { FILE_TYPES, readFile } from "@/lib/read-file";
import { button, field, primary } from "./ui";

export function ImportReports({ onAdd, onClose }: { onAdd: (drafts: Draft[]) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<{ drafts: Draft[]; problems: string[] }>({ drafts: [], problems: [] });
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState("");
  const pasted = readReports(text);
  const all = [...files.drafts.map((d, i) => ({ d, key: `f${i}` })), ...pasted.drafts.map((d, i) => ({ d, key: `p${i}` }))];
  const chosen = all.filter((x) => !skipped.has(x.key)).map((x) => x.d);
  const problems = [...files.problems, ...(pasted.problem ? [pasted.problem] : [])];

  async function read(picked: FileList | null) {
    const drafts: Draft[] = [], bad: string[] = [];
    setBusy("Reading the files…");
    for (const f of [...(picked ?? [])]) {
      const result = await readFile(f).catch(() => ({ drafts: [], problem: "This file could not be read." }));
      drafts.push(...result.drafts);
      if (result.problem) bad.push(`${f.name}: ${result.problem}`);
    }
    setFiles({ drafts, problems: bad });
    setSkipped(new Set());
    setBusy("");
  }

  async function readUrl() {
    setBusy("Reading the page…");
    let result: { drafts: Draft[]; problem?: string };
    try {
      const reply = await fetch("/api/link", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url }) });
      result = await reply.json();
    } catch {
      result = { drafts: [], problem: "The page could not be read. Check your connection." };
    }
    setFiles((before) => ({ drafts: [...before.drafts, ...result.drafts], problems: result.problem ? [result.problem] : [] }));
    if (result.drafts.length) setUrl("");
    setBusy("");
  }

  return (
    <div
      className="mb-5 rounded border border-border p-3"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); void read(e.dataTransfer.files); }}
    >
      <label className="text-sm">
        Paste reports, with a blank line or --- between them
        <textarea rows={6} className={`${field} mt-2 w-full`} value={text} onChange={(e) => { setText(e.target.value); setSkipped(new Set()); }} placeholder={"Source: Police statement\nDate: 11/12/2026 09:30\nGrade: A1\nThere was no explosion at the station."} />
      </label>
      <label className="mt-2 block text-sm text-muted">
        Or choose or drop files (PDF, email, txt, md, csv, json)
        <input type="file" multiple accept={FILE_TYPES} className="mt-1 block w-full text-sm" onChange={(e) => void read(e.target.files)} />
      </label>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (url.trim() && !busy) void readUrl(); }}>
        <input aria-label="Web link" type="url" className={`${field} min-w-0 flex-1`} placeholder="Or paste a web link" value={url} onChange={(e) => setUrl(e.target.value)} />
        <button className={button} disabled={!url.trim() || !!busy}>Read link</button>
      </form>
      <p role="status" className="text-sm text-muted">{busy}</p>
      {problems.map((p) => <p key={p} className="mt-2 text-sm text-warning">{p}</p>)}
      {all.length > 0 && (
        <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto border-t border-border pt-3 text-sm">
          {all.map(({ d, key }) => (
            <li key={key}>
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-1 accent-accent" checked={!skipped.has(key)} onChange={() => { const next = new Set(skipped); if (!next.delete(key)) next.add(key); setSkipped(next); }} />
                <span className="min-w-0">
                  {d.title} <span className="font-mono text-muted">{d.reliability}{d.credibility}</span>
                  <span className="block text-xs text-muted">{d.published ? d.published.replace("T", " ") : "No date"}. {d.text.length > 90 ? `${d.text.slice(0, 90)}…` : d.text}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex gap-2">
        <button className={primary} disabled={!chosen.length} onClick={() => onAdd(chosen)}>Add {chosen.length || ""} report{chosen.length === 1 ? "" : "s"}</button>
        <button className={button} onClick={onClose}>Cancel</button>
      </div>
      <p className="mt-2 text-xs text-muted">Files are read in your browser. Links are opened by our server, and the website will see that visit. Reports without a grade start as F6, &ldquo;cannot be judged&rdquo;, until you grade them.</p>
    </div>
  );
}
