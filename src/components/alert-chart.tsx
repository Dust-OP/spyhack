"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui-kit/tooltip";
import type { Alert } from "@/lib/detect";

const HOUR = 3_600_000;
const label = (t: number) => new Date(t).toISOString().slice(5, 16).replace("T", " ");

/** Alerts over time. One bar covers an hour, or longer when the log covers more than a day. */
export function AlertChart({ alerts, from, to }: { alerts: Alert[]; from: number; to: number }) {
  let step = HOUR;
  while ((to - from) / step > 23) step *= 2;
  const start = Math.floor(from / step) * step;
  const bars = Array.from({ length: Math.floor((to - start) / step) + 1 }, (_, i) => {
    const t = start + i * step;
    return { t, alerts: alerts.filter((a) => a.events[0].time >= t && a.events[0].time < t + step) };
  });
  const top = Math.max(1, ...bars.map((b) => b.alerts.length));
  const every = Math.ceil(bars.length / 5);

  return (
    <figure data-slot="chart" aria-label="Alerts over time">
      <div className="relative h-44 border-b border-border">
        <span className="absolute top-0 left-0 w-full border-t border-border/60 text-xs text-muted tabular-nums">{top}</span>
        <div className="absolute inset-0 flex items-end gap-0.5 pl-6">
          {bars.map((b) =>
            b.alerts.length === 0 ? (
              <span key={b.t} className="flex-1" />
            ) : (
              <Tooltip key={b.t}>
                <TooltipTrigger asChild>
                  <button type="button" className="group flex h-full flex-1 items-end justify-center" aria-label={`${label(b.t)}: ${b.alerts.length} alert${b.alerts.length === 1 ? "" : "s"}. ${b.alerts.map((a) => a.title).join(". ")}`}>
                    <span className="w-full max-w-6 rounded-t bg-lav group-hover:brightness-110" style={{ height: `${(b.alerts.length / top) * 100}%` }} />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="block max-w-72">
                  <p className="font-medium">{label(b.t)}, {b.alerts.length} alert{b.alerts.length === 1 ? "" : "s"}</p>
                  <ul className="mt-1">{b.alerts.map((a) => <li key={a.id}>{a.title}</li>)}</ul>
                </TooltipContent>
              </Tooltip>
            ),
          )}
        </div>
      </div>
      <div className="flex gap-0.5 pt-1.5 pl-6 font-mono text-xs text-muted" aria-hidden="true">
        {bars.map((b, i) => <span key={b.t} className="w-0 flex-1 whitespace-nowrap">{i % every === 0 && bars.length - i >= Math.min(every, 3) ? label(b.t).slice(step >= 24 * HOUR ? 0 : 6, step >= 24 * HOUR ? 5 : 11) : ""}</span>)}
      </div>
      <figcaption className="mt-2 text-xs text-muted">Times are in UTC. Each bar covers {step / HOUR === 1 ? "one hour" : `${step / HOUR} hours`}.</figcaption>
    </figure>
  );
}
