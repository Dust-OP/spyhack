"use client";

import { useState } from "react";
import type { Need, Status } from "@/lib/plan";
import { button, field, Panel } from "./ui";

const COLOUR: Record<Status, string> = {
  Answered: "text-accent", "Partly answered": "text-warning", Conflicting: "text-critical", "Not answered": "text-critical",
};

type Props = { question: string; onQuestion: (q: string) => void; answer: string; needs: Need[]; onAdd: (claim: string) => void; onRemove: (claim: string) => void };

export function PlanStep({ question, onQuestion, answer, needs, onAdd, onRemove }: Props) {
  const [claim, setClaim] = useState("");
  const next = needs.find((n) => n.next);
  const done = needs.filter((n) => n.status === "Answered").length;
  return (
    <>
      <Panel title="The question">
        <input aria-label="Question" className={`${field} w-full text-base`} value={question} onChange={(e) => onQuestion(e.target.value)} />
        <p className="mt-3">{answer}</p>
        {next && (
          <p className="mt-3 rounded border border-accent p-3 text-sm"><span className="text-muted">Find out next: </span>{next.next}</p>
        )}
      </Panel>
      <Panel title="What we need to find out" side={<span className="text-sm text-muted">{done} of {needs.length} answered</span>}>
        <ul className="divide-y divide-border">
          {needs.map((n) => (
            <li key={n.id} className="grid gap-x-4 gap-y-1 py-3 first:pt-0 sm:grid-cols-[1fr_130px]">
              <p>{n.question}</p>
              <p className={`text-sm sm:text-right ${COLOUR[n.status]}`}>{n.status}</p>
              <div className="text-sm text-muted sm:col-span-2">
                <p>{n.found}{n.from.length > 0 && <span className="font-mono text-xs"> [{n.from.join(", ")}]</span>}</p>
                {n.next && <p className="mt-0.5 text-foreground">Next: {n.next}</p>}
                {n.id.startsWith("own-") && <button className="mt-1 cursor-pointer text-sm text-muted hover:text-critical focus-visible:outline-2 focus-visible:outline-accent" onClick={() => onRemove(n.question)}>Remove</button>}
              </div>
            </li>
          ))}
        </ul>
        <form className="mt-3 flex gap-2 border-t border-border pt-4" onSubmit={(e) => { e.preventDefault(); if (claim.trim()) { onAdd(claim.trim()); setClaim(""); } }}>
          <input aria-label="Statement to check" className={`${field} min-w-0 flex-1`} placeholder="Add a statement to check, such as: Customer data was stolen" value={claim} onChange={(e) => setClaim(e.target.value)} />
          <button className={button}>Add</button>
        </form>
      </Panel>
    </>
  );
}
