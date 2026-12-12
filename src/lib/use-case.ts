"use client";

import { useSyncExternalStore } from "react";
import { sampleLog } from "./case";
import type { AiRaised, Incident } from "./detect";
import type { Finding } from "./findings";
import type { Outcome } from "./triage";
import type { Corrections } from "./verify";

/**
 * Where a step number leads on the incident page. 0 and 5 open the Answer tab, 6 opens the
 * Report tab. The rest open the Evidence tab at one part of it.
 */
export const EVIDENCE = { happened: 1, reports: 2, claims: 3, explanation: 4, allClosed: 7 } as const;
export const isEvidence = (step: number) => (Object.values(EVIDENCE) as number[]).includes(step);

/** The AI that reads new log lines by itself. `busy` is how many it is reading now, and `seen` is what it has read. */
export type Watch = { on: boolean; busy: number; seen: string[]; did: { at: number; note: string }[]; problem: string };

/** What the overview and the incident page share. Kept in memory, so a reload starts again from the sample. */
type CaseState = { log: string; selectedKey: string; step: number; checkReports: boolean; corrections: Corrections; /** What a person approved from an AI, by incident. */ findings: Record<string, Finding[]>; /** Cases an AI raised from lines no rule matched. */ raised: AiRaised[]; watch: Watch };

const initial: CaseState = { log: sampleLog, selectedKey: "", step: 0, checkReports: true, corrections: {}, findings: {}, raised: [], watch: { on: false, busy: 0, seen: [], did: [], problem: "" } };
let state = initial;
const listeners = new Set<() => void>();

function set(change: Partial<CaseState>) {
  state = { ...state, ...change };
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const setLog = (log: string) => set({ log, watch: { ...state.watch, problem: "" } });
/** These read the latest log, so they are safe to call after waiting for a page to load. */
export function addLogLines(lines: string[]): string[] {
  const have = new Set(state.log.split("\n").map((l) => l.trim()));
  const fresh = [...new Set(lines)].filter((l) => !have.has(l));
  if (fresh.length) setLog([state.log.trimEnd(), ...fresh].filter(Boolean).join("\n"));
  return fresh;
}
export const removeLogLines = (lines: string[]) => set({ log: state.log.split("\n").filter((l) => !lines.includes(l.trim())).join("\n") });
export const setSelectedKey = (selectedKey: string) => set({ selectedKey });
export const setStep = (step: number) => set({ step });
/** Opens an incident at its answer. */
export const openIncident = (selectedKey: string) => set({ selectedKey, step: 0 });
export const setCheckReports = (checkReports: boolean) => set({ checkReports });
export const approveFinding = (key: string, f: Finding) => set({ findings: { ...state.findings, [key]: [...(state.findings[key] ?? []), f] } });
export const setWatch = (change: Partial<Watch>) => set({ watch: { ...state.watch, ...change } });
/** Saves what the AI did. Its answer is dropped if the watch was turned off while it was reading. */
export function finishRead(lines: string[], { raise, note }: Outcome) {
  const { watch, raised } = state;
  if (!watch.on) return setWatch({ busy: 0 });
  set({
    raised: raise ? [...raised, raise] : raised,
    watch: { ...watch, busy: 0, seen: [...watch.seen, ...lines], did: [{ at: Date.now(), note }, ...watch.did].slice(0, 8) },
  });
}
export const setRaised = (raised: AiRaised[]) => set({ raised });
export const setCorrections = (corrections: Corrections) => set({ corrections });

export function useCase() {
  return useSyncExternalStore(subscribe, () => state, () => initial);
}

/** Incident numbers change when the ranking does, so identify one by its first alert. */
export const incidentKey = (i: Incident) => `${i.alerts[0].title}|${i.events[0].raw}`;
