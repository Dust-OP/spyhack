"use client";

import { useSyncExternalStore } from "react";
import { sampleLog } from "./case";
import type { Incident } from "./detect";
import type { Corrections } from "./verify";

/** What the overview and the incident page share. Kept in memory, so a reload starts again from the sample. */
type CaseState = { log: string; selectedKey: string; step: number; checkReports: boolean; corrections: Corrections };

const initial: CaseState = { log: sampleLog, selectedKey: "", step: 0, checkReports: true, corrections: {} };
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

export const setLog = (log: string) => set({ log });
export const setSelectedKey = (selectedKey: string) => set({ selectedKey });
export const setStep = (step: number) => set({ step });
/** Opens an incident at its first step. */
export const openIncident = (selectedKey: string) => set({ selectedKey, step: 0 });
export const setCheckReports = (checkReports: boolean) => set({ checkReports });
export const setCorrections = (corrections: Corrections) => set({ corrections });

export function useCase() {
  return useSyncExternalStore(subscribe, () => state, () => initial);
}

/** Incident numbers change when the ranking does, so identify one by its first alert. */
export const incidentKey = (i: Incident) => `${i.alerts[0].title}|${i.events[0].raw}`;
