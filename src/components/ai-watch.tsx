"use client";

import Link from "next/link";
import { useEffect } from "react";
import { analyse } from "@/lib/detect";
import { decide, READ_AT_ONCE } from "@/lib/triage";
import { finishRead, setWatch, useCase } from "@/lib/use-case";
import { useReports } from "@/lib/use-reports";

/** Runs on every page, and shows its state at the top. While it is on, the AI reads each new log line that no rule matched, without being asked. */
export function AiWatch() {
  const { log, raised, watch } = useCase();
  const { reports } = useReports();
  const { on, busy, seen, problem } = watch;

  useEffect(() => {
    if (!on || busy || problem) return;
    const { events, incidents } = analyse(log, reports, true, {}, raised);
    const known = new Set([...incidents.flatMap((i) => i.events.map((e) => e.raw)), ...seen]);
    const lines = events.filter((e) => !known.has(e.raw)).slice(0, READ_AT_ONCE).map(({ line, raw }) => ({ line, raw }));
    if (!lines.length) return;
    setWatch({ busy: lines.length });
    fetch("/api/triage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines }) })
      .then(async (reply) => {
        const body = (await reply.json()) as { answer?: string; problem?: string };
        if (!body.answer) throw new Error(body.problem);
        finishRead(lines.map((l) => l.raw), decide(body.answer, lines));
      })
      .catch((error: Error) => setWatch({ busy: 0, problem: error.message || "The AI could not be reached." }));
  }, [on, busy, problem, seen, log, reports, raised]);
  if (!on) return null;
  return (
    <Link href="/incidents#ai-watch" className="flex items-center gap-2 rounded border border-border px-2.5 py-1 text-sm hover:border-accent">
      <span aria-hidden="true" className={`size-2 rounded-full ${problem ? "bg-warning" : "bg-accent"} ${busy ? "motion-safe:animate-pulse" : ""}`} />
      {problem ? "AI stopped" : busy ? "AI is reading" : "AI is watching"}{raised.length > 0 && <span className="text-muted">{raised.length} sent to a person</span>}
    </Link>
  );
}
