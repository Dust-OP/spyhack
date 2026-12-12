"use client";

import { CREDIBILITY, RELIABILITY, type Credibility, type Reliability } from "@/lib/case";
import { linkCopies } from "@/lib/origin";
import { useReports } from "@/lib/use-reports";
import { button, field, Panel } from "./ui";

export function ReportEditor() {
  const { reports, edited, update, add, remove, reset } = useReports();
  const linked = new Map(linkCopies(reports).map((r) => [r.id, r]));
  return (
    <Panel
      title={`Reports (${reports.length})`}
      side={
        <div className="flex gap-2">
          {edited && <button className={button} onClick={reset}>Restore sample</button>}
          <button className={button} onClick={add}>Add report</button>
        </div>
      }
    >
      <ul className="max-h-[640px] space-y-5 overflow-y-auto pr-1">
        {reports.map((r) => (
          <li key={r.id}>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm text-accent">{r.id}</span>
              <input aria-label={`Title of ${r.id}`} className={`${field} min-w-0 flex-1`} value={r.title} onChange={(e) => update(r.id, { title: e.target.value })} />
              <button className="cursor-pointer px-1 text-sm text-muted hover:text-critical focus-visible:outline-2 focus-visible:outline-accent" onClick={() => remove(r.id)} aria-label={`Remove ${r.id}`}>
                Remove
              </button>
            </div>
            <textarea aria-label={`Text of ${r.id}`} rows={3} placeholder="Paste the report text" className={`${field} mt-2 w-full`} value={r.text} onChange={(e) => update(r.id, { text: e.target.value })} />
            <div className="mt-1 grid grid-cols-2 gap-2">
              <label className="text-xs text-muted">
                Source
                <select className={`${field} mt-1 w-full text-foreground`} value={r.reliability} onChange={(e) => update(r.id, { reliability: e.target.value as Reliability })}>
                  {Object.entries(RELIABILITY).map(([k, v]) => <option key={k} value={k}>{k}: {v}</option>)}
                </select>
              </label>
              <label className="text-xs text-muted">
                Information
                <select className={`${field} mt-1 w-full text-foreground`} value={r.credibility} onChange={(e) => update(r.id, { credibility: Number(e.target.value) as Credibility })}>
                  {Object.entries(CREDIBILITY).map(([k, v]) => <option key={k} value={k}>{k}: {v}</option>)}
                </select>
              </label>
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs text-muted">
              Repeats
              <select className={`${field} text-foreground`} value={r.repeats ?? (r.original ? "original" : "")} onChange={(e) => update(r.id, { repeats: ["", "original"].includes(e.target.value) ? undefined : e.target.value, original: e.target.value === "original" || undefined })}>
                <option value="">Work it out from the wording</option>
                <option value="original">Nothing, it is original</option>
                {reports.filter((x) => x.id !== r.id).map((x) => <option key={x.id} value={x.id}>{x.id}: {x.title}</option>)}
              </select>
            </label>
            {linked.get(r.id)?.shared && (
              <p className="mt-1 text-xs text-warning">Looks like a copy of {linked.get(r.id)?.repeats}: {Math.round((linked.get(r.id)?.shared ?? 0) * 100)}% of the wording matches.</p>
            )}
            <label className="mt-2 flex items-center gap-2 text-xs text-muted">
              Published
              <input type="datetime-local" className={`${field} text-foreground`} value={r.published ?? ""} onChange={(e) => update(r.id, { published: e.target.value || undefined })} />
            </label>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
