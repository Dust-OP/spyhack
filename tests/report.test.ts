import assert from "node:assert/strict";
import { test } from "node:test";
import { buildBrief } from "../src/lib/brief.ts";
import { sampleLog, sampleReports } from "../src/lib/case.ts";
import { checkCitations } from "../src/lib/citations.ts";
import { analyse } from "../src/lib/detect.ts";
import { methodsFor } from "../src/lib/disarm.ts";
import { ENTITY_TYPES } from "../src/lib/entities.ts";
import { compareExplanations } from "../src/lib/explain.ts";
import { answerFor, planFor } from "../src/lib/plan.ts";
import { buildReport } from "../src/lib/report.ts";
import { checkClaim } from "../src/lib/verify.ts";

test("the method is named for a false claim, never for a true one", () => {
  const ids = (claim: string, reports = sampleReports) => methodsFor(checkClaim(claim, reports)).map((m) => m.id);
  assert.deepEqual(ids("The attack came from 198.51.100.20"), ["T0118", "T0023"]);
  assert.deepEqual(ids("The attack came from 203.0.113.45"), []);
  const post = "BREAKING there was a huge explosion at the central station this morning and many people are hurt";
  const rumour = ["A", "B", "C"].map((t, i) => ({ id: `S${i + 1}`, title: t, text: post, reliability: "F" as const, credibility: 6 as const, published: `2026-12-11T0${i}:00` }));
  assert.deepEqual(ids("There was an explosion at the station", rumour), ["T0084.001"]);
});

test("every statement in the report names a real source or says the app worked it out", () => {
  for (const incident of analyse(sampleLog, sampleReports).incidents) {
    const needs = planFor(incident, sampleReports);
    const plan = { question: "Q?", answer: answerFor(incident, needs), needs, compared: compareExplanations(incident, sampleReports) };
    const { citations } = buildReport("Case", sampleReports, ENTITY_TYPES, true, {}, plan);
    assert.deepEqual([citations.unsourced, citations.missing], [[], []]);
    assert.ok(citations.sourced > citations.workedOut);
  }
  const bad = checkCitations("## Findings\n- The attackers also stole every customer record last year.\n- The server was attacked from outside the company network [S42].", ["S1"]);
  assert.deepEqual([bad.unsourced.length, bad.missing], [2, ["S42"]]);
});

test("the one-page summary keeps held actions on hold", () => {
  const incident = analyse(sampleLog, sampleReports).incidents.find((i) => i.title.startsWith("Large transfer"))!;
  const needs = planFor(incident, sampleReports);
  const brief = buildBrief("Case", incident, { question: "Q?", answer: answerFor(incident, needs), needs, compared: compareExplanations(incident, sampleReports) });
  assert.match(brief, /Block 198\.51\.100\.20:\*\* on hold/);
  assert.ok(brief.split(/\s+/).length < 350);
});
