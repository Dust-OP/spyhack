// A second test of one rule, on attacks and computers the first test never used.
//   node scripts/evidence/second.mjs            uses AI answers already saved
//   node scripts/evidence/second.mjs --ask-ai   also asks the AI
//
// Fixed before the AI saw any of these cases:
// - The rule is routeCase() in src/lib/route.ts. It was chosen on the first test.
// - Attacks: every file in EVTX-ATTACK-SAMPLES that records a program start. None are left out.
// - Normal: the same number of cases from a Windows 11 computer, cut to the same sizes, with no overlap.
// - Tool names are hidden. Model, prompt and batch size are the same as in the first test.
// - Main numbers: attacks that reach a person, and normal cases that reach a person.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { routeCase } from "../../src/lib/route.ts";
import { fromWindows } from "../../src/lib/windows.ts";
import { ask, flat, hideTools, json, linesFor, MODEL, serious, starts } from "./shared.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const data = `${root}.evidence/second`;
mkdirSync(`${data}/answers`, { recursive: true });
const lines = (file) => readFileSync(`${data}/${file}`, "utf8").trim().split("\n").map((l) => JSON.parse(l));

const more = json(new URL("giveaways-second.json", import.meta.url)).map(([from, to]) => [new RegExp(from, "gi"), to]);
const mask = (fields) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, more.reduce((t, [from, to]) => t.replace(from, to), v)]));
const hide = (events) => hideTools(events).map((e) => ({ ...e, fields: mask(e.fields), windows: mask(e.windows) }));

let seed = 20261213;
const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const makeCase = (name, attack, events) => ({ name, attack, rules: serious(events), lines: linesFor(events) });

const cases = lines("attacks.jsonl")
  .map(({ name, rows }) => ({ name, events: hide(starts(fromWindows(rows))) }))
  .filter(({ events }) => events.length)
  .map(({ name, events }) => makeCase(name, true, events));
const attacks = cases.length;
const pool = hide(starts(fromWindows(lines("normal.jsonl"))));
const sizes = shuffle(cases.map((c) => c.lines.length));
const gap = Math.floor((pool.length - sizes.reduce((a, b) => a + b, 0)) / sizes.length);
if (gap < 0) throw new Error("Not enough normal activity for cases that do not overlap");
let at = 0;
for (const size of sizes) { cases.push(makeCase(`win11-client@${at}`, false, pool.slice(at, at + size))); at += size + gap; }
shuffle(cases).forEach((c, i) => (c.id = `C${String(i + 1).padStart(3, "0")}`));
console.log(`${attacks} attacks, ${cases.length - attacks} normal, rules fired on ${cases.filter((c) => c.attack && c.rules).length} and ${cases.filter((c) => !c.attack && c.rules).length}`);

const batches = Array.from({ length: Math.ceil(cases.length / 8) }, (_, i) => [cases.slice(i * 8, i * 8 + 8), `${data}/answers/${i}.json`]);
if (process.argv.includes("--ask-ai")) {
  const todo = batches.filter(([, file]) => !existsSync(file));
  await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) await ask(...todo.shift()); }));
}
if (!batches.every(([, file]) => existsSync(file))) { console.log("No saved AI answers yet"); process.exit(); }

const answers = new Map(batches.flatMap(([, file]) => json(file).answers).map((a) => [a.id, a]));
for (const c of cases) {
  const a = answers.get(c.id);
  if (!a) throw new Error(`No answer for ${c.id}`);
  const real = a.evidence.filter((e) => flat(e.quote) && flat(c.lines[e.line - 1] ?? "").includes(flat(e.quote))).length;
  Object.assign(c, { verdict: a.verdict, reason: a.reason, quoteIsReal: real > 0, badQuotes: a.evidence.length - real });
  c.route = routeCase(c.rules, { verdict: a.verdict, quoteIsReal: c.quoteIsReal });
}
writeFileSync(`${root}docs/evidence-second.json`, JSON.stringify({
  date: "2026-12-12", model: MODEL, samples: readFileSync(`${data}/sha.txt`, "utf8").trim(),
  cost: batches.reduce((sum, [, file]) => sum + json(file).cost, 0),
  cases: cases.map(({ name, attack, rules, verdict, quoteIsReal, badQuotes, route, reason }) => ({ name, attack, rules, verdict, quoteIsReal, badQuotes, route, reason })),
}, null, 1) + "\n");
// A smaller copy for the "How AI helps" page: [name, attack, rules fired, AI verdict, quote is real, reason].
writeFileSync(`${root}src/data/second-test.json`, JSON.stringify({
  date: "2026-12-12", model: MODEL,
  cases: cases.map((c) => [c.name.replace(/\.evtx$/, ""), +c.attack, +c.rules, c.verdict, +c.quoteIsReal, c.reason]),
}).replaceAll("],[", "],\n[") + "\n");
for (const attack of [true, false]) {
  const group = cases.filter((c) => c.attack === attack);
  const count = (test) => group.filter(test).length;
  console.log(attack ? "attacks" : "normal", group.length, {
    rules: count((c) => c.rules), now: count((c) => c.route === "now"), check: count((c) => c.route === "check"), low: count((c) => c.route === "low"),
    attack: count((c) => c.verdict === "attack"), cannot_tell: count((c) => c.verdict === "cannot_tell"), harmless: count((c) => c.verdict === "harmless"), badQuotes: group.reduce((n, c) => n + c.badQuotes, 0),
  });
}
