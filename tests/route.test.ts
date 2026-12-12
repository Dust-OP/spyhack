import assert from "node:assert/strict";
import { test } from "node:test";
import { sampleLog, sampleReports } from "../src/lib/case.ts";
import { analyse } from "../src/lib/detect.ts";
import type { Finding } from "../src/lib/findings.ts";
import { routeCase, withAi } from "../src/lib/route.ts";
import { DESIGNS, reached } from "../src/lib/second-test.ts";

test("the AI can send a case up but never down", () => {
  assert.equal(routeCase(true, { verdict: "harmless", quoteIsReal: true }), "now");
  assert.equal(routeCase(false, { verdict: "attack", quoteIsReal: true }), "now");
  assert.equal(routeCase(false, { verdict: "attack", quoteIsReal: false }), "check");
  assert.equal(routeCase(false, { verdict: "cannot_tell", quoteIsReal: false }), "check");
  assert.equal(routeCase(false, { verdict: "harmless", quoteIsReal: true }), "low");

  const says = (verdict: "attack" | "harmless" | "cannot_tell"): Finding => ({ kind: "log", id: "log", verdict, reason: "", evidence: [{ line: 1, quote: "a real quote" }] });
  const { incidents } = analyse(sampleLog, sampleReports);
  for (const i of incidents) assert.equal(withAi(i, [says("harmless")]).handling, i.handling);
  const quiet = incidents.find((i) => i.handling === "Keep on record")!;
  assert.equal(withAi(quiet, [says("cannot_tell")]).handling, "Analyst review");
  assert.equal(withAi(quiet, [says("attack"), says("harmless")]).handling, "Needs a person now");
});

test("the second test still gives the results we publish", () => {
  const results = Object.fromEntries(DESIGNS.map((d) => { const r = reached(d.route); return [d.id, [r.attacks, r.normal]]; }));
  assert.deepEqual(results, { rules: [66, 3], ai: [113, 0], both: [117, 3], ours: [136, 5] });
});

test("an AI can raise a case from lines no rule matched, but gets no power to cut anything off", () => {
  const line = "2026-12-11T09:00:00Z proc start host=HR-09 user=amira cmd=\"notepad.exe notes.txt\"";
  assert.equal(analyse(line, []).incidents.length, 0);
  const raise = (verdict: "attack" | "cannot_tell") => analyse(line, [], true, {}, [{ verdict, reason: "x", lines: [line] }]).incidents[0];
  assert.equal(raise("attack").handling, "Needs a person now");
  assert.equal(raise("cannot_tell").handling, "Analyst review");
  // The score shows the same thing, so the case is not at the bottom of the list.
  assert.deepEqual([raise("attack").score, raise("cannot_tell").score], [70, 35]);
  assert.deepEqual(raise("attack").actions, []);
  // A line that is no longer in the log raises nothing.
  assert.equal(analyse(line, [], true, {}, [{ verdict: "attack", reason: "x", lines: ["gone"] }]).incidents.length, 0);
});
