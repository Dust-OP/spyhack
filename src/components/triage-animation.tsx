"use client";

import { useEffect, useRef, useState } from "react";
import { ROUTE, type Route } from "@/lib/route";
import { cases, DESIGNS, reached, type TestCase } from "@/lib/second-test";
import { button, primary } from "./ui";

type Place = "waiting" | Route;
const ours = DESIGNS[3].route;
const total = cases.length;
const n = (test: (c: TestCase) => boolean) => cases.filter(test).length;
const result = reached(ours);
const missed = result.ofAttacks - result.attacks;
const byRules = n((c) => c.rules);
const byAi = n((c) => !c.rules && ours(c) === "now");
const unsure = n((c) => ours(c) === "check");
const low = n((c) => ours(c) === "low");

const STEPS: { title: string; text: string; place: (c: TestCase) => Place; truth?: boolean; compare?: boolean }[] = [
  { title: "The cases arrive", text: `Each dot is a short piece of a real Windows log. ${result.ofAttacks} contain an attack and ${result.ofNormal} show normal work. We know which is which, but the rules and the AI are not told.`, place: () => "waiting" },
  { title: "Rules read them first", text: `Fixed rules look for known attack methods. They send ${byRules} cases to a person. The rest do not match any rule, which does not make them safe.`, place: (c) => (c.rules ? "now" : "waiting") },
  { title: "The AI must show proof", text: `The AI reads every case. If it says “attack”, it must copy the exact words that show it, and code checks they are really in the log. This adds ${byAi} cases.`, place: (c) => (ours(c) === "now" ? "now" : "waiting") },
  { title: "“I cannot tell” goes to a person", text: `The AI is unsure about ${unsure} more cases. Doubt is useful information, so a person checks them.`, place: (c) => (ours(c) === "low" ? "waiting" : ours(c)) },
  { title: "“Harmless” does not close a case", text: `The AI calls the last ${low} cases harmless. They move to the bottom of the list, but they stay open. Only a person can close one.`, place: ours },
  { title: "Now we look at the truth", text: `${result.attacks} of ${result.ofAttacks} attacks reached a person, and only ${result.normal} of ${result.ofNormal} normal cases did. ${missed} attacks were missed. Because nothing was closed, they can still be found.`, place: ours, truth: true },
  { title: "Compare it with other designs", text: "", place: ours, truth: true, compare: true },
];
const LAST = STEPS.length - 1;

const LANES: { id: Place; name: string; note: string }[] = [
  { id: "waiting", name: "Waiting", note: "Nobody has decided yet" },
  { id: "now", name: ROUTE.now, note: "A rule fired, or the AI showed proof" },
  { id: "check", name: ROUTE.check, note: "The AI could not tell" },
  { id: "low", name: ROUTE.low, note: "Low priority, still open" },
];

const LABEL = 54;
/** Where every dot goes, for a given width. Lanes keep one height in all steps, so nothing jumps. */
function layout(width: number, place: (c: TestCase) => Place, done: boolean) {
  const wide = width >= 720;
  const pitch = wide ? 16 : 13;
  const left = wide ? Math.round(width * 0.36) : width;
  const lanes = LANES.map((lane) => {
    const w = lane.id === "waiting" ? left : wide ? width - left - 40 : width;
    const perRow = Math.max(1, Math.floor((w - 24) / pitch));
    const most = lane.id === "waiting" ? (done && !wide ? 0 : total) : lane.id === "check" ? 30 : total - 60;
    return { ...lane, x: !wide || lane.id === "waiting" ? 0 : left + 40, y: 0, w, perRow, h: LABEL + Math.ceil(most / perRow) * pitch + 12 };
  });
  if (wide) {
    let y = 0;
    for (const lane of lanes.slice(1)) { lane.y = y; y += lane.h + 12; }
    lanes[0].h = Math.max(lanes[0].h, y - 12);
  } else {
    let y = 0;
    for (const lane of lanes) { lane.y = y; y += lane.h + 10; }
  }
  const used: Record<string, number> = {};
  // Attacks first in each lane, so the two kinds are easy to compare once the truth is shown.
  const dots = new Map<number, { x: number; y: number }>();
  const order = (c: TestCase) => (place(c) === "waiting" ? c.id : (c.attack ? 0 : 1000) + c.id);
  for (const c of [...cases].sort((a, b) => order(a) - order(b))) {
    const lane = lanes.find((l) => l.id === place(c))!;
    const i = (used[lane.id] = (used[lane.id] ?? -1) + 1);
    dots.set(c.id, { x: lane.x + 12 + (i % lane.perRow) * pitch, y: lane.y + LABEL + Math.floor(i / lane.perRow) * pitch });
  }
  return { lanes, dots, size: pitch - 4, height: Math.max(...lanes.map((l) => l.y + l.h)), counts: used };
}

const SAID = { attack: "The AI said: attack", harmless: "The AI said: harmless", cannot_tell: "The AI said: I cannot tell" };

export function TriageAnimation() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [designId, setDesign] = useState<string>("ours");
  const [picked, setPicked] = useState<TestCase>();
  const [width, setWidth] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => { setStep(step + 1); if (step + 1 >= LAST) setPlaying(false); }, 5500);
    return () => clearTimeout(timer);
  }, [playing, step]);

  const now = STEPS[step];
  const design = DESIGNS.find((d) => d.id === designId)!;
  const place = now.compare ? design.route : now.place;
  const { lanes, dots, size, height, counts } = layout(width || 900, place, !cases.some((c) => place(c) === "waiting"));
  const go = (to: number) => { setPlaying(false); setStep(to); setDesign("ours"); };
  const play = () => { if (playing) return setPlaying(false); setDesign("ours"); setStep(step >= LAST ? 0 : step + 1); setPlaying(true); };
  const score = reached(design.route);

  return (
    <div>
      <ol className="flex flex-wrap gap-1.5" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button type="button" aria-label={`Step ${i + 1}: ${s.title}`} aria-current={i === step ? "step" : undefined} onClick={() => go(i)} className={`size-9 cursor-pointer rounded border font-mono text-sm ${i === step ? "border-lav bg-lav font-semibold text-background" : i < step ? "border-lav text-lav" : "border-border text-muted hover:border-muted"}`}>{i + 1}</button>
          </li>
        ))}
      </ol>

      <div className="mt-4 min-h-36 sm:min-h-28" aria-live="polite">
        <h3 className="text-xl font-semibold tracking-tight">{now.title}</h3>
        {now.compare ? (
          <>
            <div className="mt-2 flex flex-wrap gap-2">
              {DESIGNS.map((d) => <button key={d.id} type="button" aria-pressed={d.id === designId} className={button} onClick={() => setDesign(d.id)}>{d.name}</button>)}
            </div>
            <p className="mt-2 max-w-3xl">{design.what} <strong>{score.attacks} of {score.ofAttacks} attacks</strong> and {score.normal} of {score.ofNormal} normal cases reach a person.</p>
          </>
        ) : <p className="mt-1 max-w-3xl">{now.text}</p>}
      </div>

      <div className="my-4 flex flex-wrap items-center gap-2">
        <button type="button" className={primary} onClick={play}>{playing ? "Pause" : step >= LAST ? "Play again" : "Play"}</button>
        <button type="button" className={button} disabled={step === 0} onClick={() => go(step - 1)}>Back</button>
        <button type="button" className={button} disabled={step === LAST} onClick={() => go(step + 1)}>Next</button>
        <ul className={`flex gap-4 text-sm transition-opacity sm:ml-3 ${now.truth ? "" : "opacity-0"}`} aria-hidden={!now.truth}>
          <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-critical" aria-hidden="true" />Attack</li>
          <li className="flex items-center gap-2"><span className="size-3 rounded-full border-2 border-accent" aria-hidden="true" />Normal work</li>
        </ul>
      </div>

      <div ref={box} className="triage relative" style={{ height }} onClick={(e) => { const id = (e.target as HTMLElement).dataset.case; if (id) setPicked(cases[Number(id)]); }}>
        {width > 0 && <>
          {lanes.map((l) => (
            <div key={l.id} className="absolute rounded-[12px] border border-border bg-background/50 px-3 py-2" style={{ left: l.x, top: l.y, width: l.w, height: l.h }}>
              <p className="flex items-baseline justify-between gap-2 text-sm"><span className="font-semibold">{l.name}</span><span className="font-mono">{(counts[l.id] ?? -1) + 1}</span></p>
              <p className="truncate text-xs text-muted">{l.note}</p>
            </div>
          ))}
          {cases.map((c) => {
            const at = dots.get(c.id)!;
            return <span key={c.id} data-case={c.id} className={`dot ${now.truth ? (c.attack ? "attack" : "normal") : ""} ${picked?.id === c.id ? "picked" : ""}`} style={{ width: size, height: size, transform: `translate(${at.x}px,${at.y}px)`, transitionDelay: `${(c.id % 60) * 9}ms` }} />;
          })}
        </>}
      </div>

      <p className="mt-3 min-h-16 text-sm" aria-live="polite">
        {picked ? (
          <>
            <span className="font-mono text-xs break-all text-muted">{picked.name}</span><br />
            {SAID[picked.verdict]}. “{picked.reason}” {picked.rules ? "Our rules fired." : "Our rules did not fire."}{now.truth && <strong> {picked.attack ? "It was an attack." : "It was normal work."}</strong>}
          </>
        ) : <span className="text-muted">Select a dot to see what the AI said about it.</span>}
      </p>
    </div>
  );
}
