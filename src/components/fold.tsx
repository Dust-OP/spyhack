import type { ReactNode } from "react";

/** One part of the evidence. Closed, it still shows the result in a single line. */
export function Fold({ title, result, open, onToggle, children }: { title: string; result: ReactNode; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section>
      <h3>
        <button aria-expanded={open} onClick={onToggle} className={`flex w-full cursor-pointer items-start gap-3 rounded border bg-panel p-4 text-left focus-visible:outline-2 focus-visible:outline-accent ${open ? "border-accent" : "border-border hover:border-muted"}`}>
          <span aria-hidden className={`mt-0.5 text-muted ${open ? "rotate-90" : ""}`}>›</span>
          <span className="min-w-0"><span className="block font-semibold">{title}</span><span className="mt-0.5 block text-sm text-muted">{result}</span></span>
        </button>
      </h3>
      {open && <div className="mt-3 space-y-4 sm:pl-4">{children}</div>}
    </section>
  );
}
