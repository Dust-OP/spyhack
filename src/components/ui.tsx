import type { ReactNode } from "react";
import { getProject, type ProjectSlug } from "@/lib/projects";
import type { Verdict } from "@/lib/verify";

export function PageHead({ slug, children }: { slug: ProjectSlug; children?: ReactNode }) {
  const project = getProject(slug);
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-sm text-accent">{project.challenge}</p>
        <h1 className="mt-1 text-2xl font-semibold">{project.name}</h1>
        <p className="mt-1 max-w-2xl text-muted">{project.summary}</p>
      </div>
      {children}
    </div>
  );
}

export function Panel({ title, side, children, className = "" }: { title: string; side?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded border border-border bg-panel ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <h2 className="text-sm font-medium">{title}</h2>
        {side}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

export const button =
  "cursor-pointer rounded border border-border px-3 py-1.5 text-sm hover:border-accent focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border";
export const primary =
  "cursor-pointer rounded bg-accent px-3 py-1.5 text-sm font-medium text-background hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
export const field =
  "rounded border border-border bg-background px-2.5 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-accent";

const VERDICT: Record<Verdict, string> = {
  Supported: "text-accent border-accent",
  Contradicted: "text-critical border-critical",
  Disputed: "text-warning border-warning",
  "Not enough evidence": "text-muted border-border",
};
export function VerdictTag({ verdict }: { verdict: Verdict }) {
  return <span className={`inline-block rounded border px-2 py-0.5 text-sm whitespace-nowrap ${VERDICT[verdict]}`}>{verdict}</span>;
}
