"use client";

import { EXPLANATIONS, type Changes, type Comparison, type ExplanationId, type Rating } from "@/lib/explain";
import { button, Panel } from "./ui";

const LABEL: Record<Rating, string> = { fits: "Fits", against: "Against", neutral: "Neutral" };
const COLOUR: Record<Rating, string> = { fits: "text-accent", against: "text-critical", neutral: "text-muted" };
const NEXT: Record<Rating, Rating> = { fits: "against", against: "neutral", neutral: "fits" };

type Props = { compared: Comparison; changes: Changes; onChange: (changes: Changes) => void };

export function ExplainStep({ compared, changes, onChange }: Props) {
  const { clues, ranked, best, summary, dependsOn } = compared;
  const most = Math.max(1, ...ranked.map((e) => e.against));
  const change = (clue: string, id: ExplanationId, rating: Rating) => onChange({ ...changes, [clue]: { ...changes[clue], [id]: rating } });

  return (
    <>
      <Panel title="Which explanation fits best?">
        <p>{summary}</p>
        <ol className="mt-4 divide-y divide-border">
          {ranked.map((e) => (
            <li key={e.id} className="py-3 text-sm first:pt-0 last:pb-0">
              <div className="flex flex-wrap justify-between gap-x-4">
                <span className="text-base">{e.title}</span>
                <span className={e === best ? "text-accent" : e.open ? "text-warning" : "text-muted"}>{e === best ? "Fits best" : e.open ? "Not ruled out" : "Less likely"}</span>
              </div>
              <div className="mt-2 flex items-center gap-3 text-muted">
                <span className="h-2 flex-1 overflow-hidden rounded bg-background"><span className="block h-full bg-critical" style={{ width: `${(e.against / most) * 100}%` }} /></span>
                <span>Evidence against: <span className="font-mono">{e.against.toFixed(1)}</span></span>
              </div>
              {!best && e.open && <p className="mt-2">To test it: {e.test}</p>}
            </li>
          ))}
        </ol>
        <p className="mt-4 border-t border-border pt-3 text-sm text-muted">
          {dependsOn.length
            ? `This would change if ${dependsOn.length === 1 ? "this piece" : `any of these ${dependsOn.length} pieces`} of evidence turned out to be wrong:`
            : "No single piece of evidence changes this result."}
        </p>
        {dependsOn.length > 0 && <ul className="mt-1 list-disc pl-5 text-sm">{dependsOn.map((c) => <li key={c.id}>{c.text}</li>)}</ul>}
      </Panel>

      <Panel title="The evidence" side={Object.keys(changes).length > 0 && <button className={button} onClick={() => onChange({})}>Undo my changes</button>}>
        <details>
        <summary className="cursor-pointer text-sm text-muted hover:text-foreground">See how each of the {clues.length} pieces was rated, or change a rating</summary>
        <p className="mt-3 text-sm text-muted">These ratings come from fixed rules. Select one to change it.</p>
        <ul className="mt-2 divide-y divide-border">
          {clues.map((c) => (
            <li key={c.id} className="py-4 last:pb-0">
              <p className="text-sm">{c.text} <span className="font-mono text-xs text-muted">[{c.from.join(", ")}]</span></p>
              {!c.useful && <p className="mt-1 text-sm text-muted">This does not help to choose between them.</p>}
              <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
                {EXPLANATIONS.map((e) => (
                  <button
                    key={e.id}
                    className={`${button} flex flex-col text-left`}
                    onClick={() => change(c.id, e.id, NEXT[c.ratings[e.id]])}
                  >
                    <span className="text-xs text-muted">{e.title}</span>
                    <span className={`mt-auto pt-1 ${COLOUR[c.ratings[e.id]]}`}>{LABEL[c.ratings[e.id]]}{c.changed.includes(e.id) && " (changed by you)"}</span>
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
        </details>
      </Panel>
    </>
  );
}
