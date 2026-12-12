import assert from "node:assert/strict";
import { test } from "node:test";
import { sampleAttackLines, sampleClaims, sampleLog, sampleReports } from "../src/lib/case.ts";
import { analyse, reportsAbout, scoreDetection } from "../src/lib/detect.ts";
import { checkClaim } from "../src/lib/verify.ts";
import { buildReport } from "../src/lib/report.ts";
import { ENTITY_TYPES } from "../src/lib/entities.ts";

test("claims get the expected verdicts", () => {
  assert.deepEqual(sampleClaims.map((c) => checkClaim(c, sampleReports).verdict), ["Contradicted", "Supported", "Not enough evidence"]);
});

test("a repeated report does not add weight", () => {
  const without = checkClaim(sampleClaims[0], sampleReports.filter((r) => r.id !== "S5"));
  const withRepeat = checkClaim(sampleClaims[0], sampleReports);
  assert.equal(withRepeat.support, without.support);
});

test("the attack is one incident at the top and harmless activity stays off the queue", () => {
  const { incidents } = analyse(sampleLog, sampleReports);
  assert.equal(incidents[0].handling, "Needs a person now");
  assert.deepEqual(scoreDetection(incidents, sampleAttackLines), { caught: 43, total: 43, falseAlarms: 0 });
});

test("checking reports stops the backup server being blocked", () => {
  const block = (checked: boolean) =>
    analyse(sampleLog, sampleReports, checked).incidents.flatMap((i) => i.actions).find((a) => a.id === "block-198.51.100.20");
  assert.ok(block(true)?.held);
  assert.ok(block(false) && !block(false)?.held);
});

test("a person's corrected reading reaches the incident", () => {
  const claim = "The attack came from 203.0.113.45";
  const verdict = (corrections = {}) =>
    analyse(sampleLog, sampleReports, true, corrections).incidents[0].intel.find((m) => m.claim === claim)?.verdict;
  assert.equal(verdict(), "Supported");
  assert.equal(verdict({ [claim]: { S1: "contradicts", S3: "contradicts" } }), "Contradicted");
});

test("an incident finds the reports that name it", () => {
  const ids = (ips: string[]) => reportsAbout({ ips, users: [], hosts: [] }, sampleReports).map((r) => r.id);
  assert.deepEqual(ids(["198.51.100.20"]), ["S4", "S5", "S6"]);
  assert.deepEqual(ids(["198.51.100.2"]), []);
});

test("bad log lines are reported, not dropped silently", () => {
  assert.deepEqual(analyse("nonsense\n2026-12-11T02:00:00Z auth login_ok host=A-01 user=x src=10.0.0.1", []).rejected, [1]);
});

test("the report cites its sources", () => {
  const { markdown } = buildReport("Case", sampleReports, ENTITY_TYPES);
  assert.match(markdown, /Contradicted:\*\* The attack came from 198\.51\.100\.20\. For: S4, S5\. Against: S6\./);
});
