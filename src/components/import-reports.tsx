"use client";

import { useState } from "react";
import { readReports, type Draft } from "@/lib/import";
import { button, field, primary } from "./ui";

const MAX_BYTES = 2_000_000;

export function ImportReports({ onAdd, onClose }: { onAdd: (drafts: Draft[]) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<{ drafts: Draft[]; problems: string[] }>({ drafts: [], problems: [] });
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const pasted = readReports(text);
  const all = [...files.drafts.map((d, i) => ({ d, key: `f${i}` })), ...pasted.drafts.map((d, i) => ({ d, key: `p${i}` }))];
  const chosen = all.filter((x) => !skipped.has(x.key)).map((x) => x.d);
  const problems = [...files.problems, ...(pasted.problem ? [pasted.problem] : [])];

  async function read(picked: FileList | null) {
    const drafts: Draft[] = [], bad: string[] = [];
    for (const f of [...(picked ?? [])]) {
      if (!/\.(txt|md|csv|json)$/i.test(f.name)) { bad.push(`${f.name}: use a txt, md, csv or json file.`); continue; }
      if (f.size > MAX_BYTES) { bad.push(`${f.name}: larger than 2 MB.`); continue; }
      const result = readReports(await f.text(), f.name);
      drafts.push(...result.drafts);
      if (result.problem) bad.push(`${f.name}: ${result.problem}`);
    }
    setFiles({ drafts, problems: bad });
    setSkipped(new Set());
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
        Or choose or drop files (txt, md, csv, json)
        <input type="file" multiple accept=".txt,.md,.csv,.json" className="mt-1 block w-full text-sm" onChange={(e) => void read(e.target.files)} />
      </label>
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
      <p className="mt-2 text-xs text-muted">Files are read in your browser. Reports without a grade start as F6, &ldquo;cannot be judged&rdquo;, until you grade them.</p>
    </div>
  );
}
