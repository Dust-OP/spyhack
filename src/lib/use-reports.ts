"use client";

import { useSyncExternalStore } from "react";
import { sampleReports, type Report } from "./case";
import type { Draft } from "./import";

// One set of reports shared by all three tools and kept in this browser only.
const KEY = "spyhack-reports-v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Report[] } = { raw: null, value: sampleReports };

function isReport(r: unknown): r is Report {
  const x = r as Report;
  return (
    !!x && typeof x.id === "string" && typeof x.title === "string" && typeof x.text === "string" &&
    "ABCDEF".includes(x.reliability) && x.credibility >= 1 && x.credibility <= 6
  );
}

function read(): Report[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cache.value;
  }
  if (raw === cache.raw) return cache.value;
  let value = sampleReports;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.every(isReport)) value = parsed;
  } catch {}
  cache = { raw, value };
  return value;
}

function write(value: Report[] | null) {
  const raw = value ? JSON.stringify(value) : null;
  cache = { raw, value: value ?? sampleReports };
  try {
    if (raw) localStorage.setItem(KEY, raw);
    else localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

// Each change starts from the latest list, so a page that finishes loading late cannot undo an edit.
export function addReports(drafts: Draft[]): string[] {
  const now = read();
  const last = Math.max(0, ...now.map((r) => Number(r.id.slice(1)) || 0));
  const added = drafts.map((d, i) => ({ ...d, id: `S${last + 1 + i}` }));
  write([...now, ...added]);
  return added.map((r) => r.id);
}
export function removeReports(ids: string[]) {
  const left = read().filter((r) => !ids.includes(r.id)).map((r) => (r.repeats && ids.includes(r.repeats) ? { ...r, repeats: undefined } : r));
  write(JSON.stringify(left) === JSON.stringify(sampleReports) ? null : left);
}
const update = (id: string, change: Partial<Report>) => write(read().map((r) => (r.id === id ? { ...r, ...change } : r)));
export const resetReports = (earlier?: Report[]) => write(earlier ?? null);
const reset = () => write(null);

export function useReports() {
  const reports = useSyncExternalStore(subscribe, read, () => sampleReports);
  return { reports, edited: reports !== sampleReports, update, reset };
}
