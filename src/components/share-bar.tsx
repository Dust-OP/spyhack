"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui-kit/tooltip";

export type Part = { name: string; value: number; fill: string; ink: string; note: string };

/** One whole split into parts, with the count printed in each part. */
export function ShareBar({ label, parts }: { label: string; parts: Part[] }) {
  const total = parts.reduce((n, p) => n + p.value, 0);
  return (
    <figure aria-label={`${label}. ${parts.map((p) => `${p.name}: ${p.value} of ${total}`).join(". ")}`}>
      <div className="flex h-7 gap-0.5">
        {parts.filter((p) => p.value).map((p) => (
          <Tooltip key={p.name}>
            <TooltipTrigger asChild>
              <button type="button" aria-label={`${p.name}: ${p.value} of ${total}. ${p.note}`} style={{ flex: `${p.value} 0 0`, background: p.fill, color: p.ink }} className="min-w-0 rounded px-2 text-left text-sm font-semibold hover:brightness-110">
                {p.value / total > 0.06 ? p.value : ""}
              </button>
            </TooltipTrigger>
            <TooltipContent className="block max-w-72">
              <p className="font-medium">{p.name}: {p.value} of {total} ({Math.round((p.value / total) * 100)}%)</p>
              <p className="mt-1">{p.note}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {parts.map((p) => <li key={p.name} className="flex items-center gap-2"><span aria-hidden="true" className="size-3 rounded-sm" style={{ background: p.fill }} />{p.name}</li>)}
      </ul>
    </figure>
  );
}
