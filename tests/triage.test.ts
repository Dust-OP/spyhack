import assert from "node:assert/strict";
import { test } from "node:test";
import { MISSED_ATTACK } from "../src/lib/case.ts";
import { analyse } from "../src/lib/detect.ts";
import { decide } from "../src/lib/triage.ts";

const lines = [{ line: 1, raw: MISSED_ATTACK[0] }, { line: 2, raw: "2019-05-12T18:50:00Z proc start host=PC-2 user=bo cmd=\"notepad.exe\"" }];
const says = (verdict: string, quote?: string, line = 1) => decide(JSON.stringify({ log: { verdict, reason: "why", evidence: quote ? [{ line, quote }] : [] } }), lines);

test("the AI watch raises cases by itself and closes nothing", () => {
  assert.equal(analyse(MISSED_ATTACK.join("\n"), []).incidents.length, 0);
  const attack = says("attack", "jabber.exe  /u /s /i:http");
  assert.deepEqual(attack.raise, { verdict: "attack", reason: "why", lines: [lines[0].raw] });
  const [incident] = analyse(MISSED_ATTACK.join("\n"), [], true, {}, [attack.raise!]).incidents;
  assert.equal(incident.handling, "Needs a person now");
  assert.equal(says("harmless", "jabber.exe  /u /s").raise, undefined);
  assert.equal(says("cannot_tell").raise?.lines.length, 2);
});

test("an answer without real proof goes to a person and is never treated as safe", () => {
  for (const bad of [says("attack", "powershell -enc evil"), says("harmless", "not in the log at all"), says("maybe"), decide("Sorry, I cannot help.", lines)]) {
    assert.equal(bad.raise?.verdict, "cannot_tell");
    assert.equal(bad.raise?.lines.length, 2);
  }
});
