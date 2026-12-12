"use client";

import { useState } from "react";
import { CREDIBILITY, RELIABILITY, type Credibility, sampleReports, type Reliability, type Report } from "@/lib/case";
import { linkCopies } from "@/lib/origin";
import { removeReports, useReports } from "@/lib/use-reports";
import { button, field, link, Panel } from "./ui";

/** The reports as a list to read. Each one can be opened to correct what the app worked out. */
export function ReportEditor({ about }: { about?: Report[] }) {
  const { reports, edited, update, reset } = useReports();
  const [open, setOpen] = useState("");
  const linked = new Map(linkCopies(reports).map((r) => [r.id, r]));
  const ids = new Set(about?.map((r) => r.id));
  const shown = about ? reports.filter((r) => ids.has(r.id) || r.id === open) : reports;
  return (
    <Panel
      title={about ? `Reports that mention this incident (${about.length} of ${reports.length})` : `Reports (${reports.length})`}
      side={edited && reports.some((r) => sampleReports.some((s) => s.id === r.id && s.title === r.title)) && <button className={button} onClick={reset}>Restore sample</button>}
    >
      {shown.length === 0 && <p className="text-muted">{about ? "None yet. Add one at the top of the page." : "No reports yet. Add one above."}</p>}
      <ul className="divide-y divide-border">
        {shown.map((r) => {
          const copy = linked.get(r.id), changing = open === r.id;
          return (
            <li key={r.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 text-sm">
                  <span className="font-mono text-accent">{r.id}</span> {r.title}{" "}
                  <span className="font-mono text-muted" title={`${RELIABILITY[r.reliability]}. ${CREDIBILITY[r.credibility]}.`}>{r.reliability}{r.credibility}</span>
                </p>
                <button className="cursor-pointer text-sm text-muted underline underline-offset-2 hover:text-accent" aria-expanded={changing} aria-label={changing ? `Finish changing ${r.id}` : `Change ${r.id}`} onClick={() => setOpen(changing ? "" : r.id)}>
                  {changing ? "Done" : "Change"}
                </button>
              </div>
              {copy?.repeats && <p className="mt-1 text-xs text-warning">{copy.shared ? `Looks like a copy of ${copy.repeats}: ${Math.round(copy.shared * 100)}% of the wording matches.` : `Repeats ${copy.repeats}.`}</p>}
              {!changing ? (
                <p className="mt-1 line-clamp-3 text-sm whitespace-pre-line text-muted">{r.text}</p>
              ) : (
                <div className="mt-2 space-y-2">
                  <input aria-label={`Title of ${r.id}`} className={`${field} w-full`} value={r.title} onChange={(e) => update(r.id, { title: e.target.value })} />
                  <textarea aria-label={`Text of ${r.id}`} rows={4} className={`${field} w-full`} value={r.text} onChange={(e) => update(r.id, { text: e.target.value })} />
                  <div className="grid grid-cols-2 gap-2">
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
                    <label className="text-xs text-muted">
                      Repeats
                      <select className={`${field} mt-1 w-full text-foreground`} value={r.repeats ?? (r.original ? "original" : "")} onChange={(e) => update(r.id, { repeats: ["", "original"].includes(e.target.value) ? undefined : e.target.value, original: e.target.value === "original" || undefined })}>
                        <option value="">Work it out from the wording</option>
                        <option value="original">Nothing, it is original</option>
                        {reports.filter((x) => x.id !== r.id).map((x) => <option key={x.id} value={x.id}>{x.id}: {x.title}</option>)}
                      </select>
                    </label>
                    <label className="text-xs text-muted">
                      Published
                      <input type="datetime-local" className={`${field} mt-1 w-full text-foreground`} value={r.published ?? ""} onChange={(e) => update(r.id, { published: e.target.value || undefined })} />
                    </label>
                  </div>
                  <button className={button} onClick={() => removeReports([r.id])}>Remove this report</button>
                </div>
              )}
              {r.url && /^https?:/i.test(r.url) && <a className={`${link} mt-1 block truncate text-xs`} href={r.url} target="_blank" rel="noreferrer">{r.url}</a>}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
