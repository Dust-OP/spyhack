import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { sampleLog } from "../src/lib/case.ts";
import { checkCitations } from "../src/lib/citations.ts";
import { collect, gradeSite, type Collect, type Found } from "../src/lib/agent/collect.ts";
import { runAgent, runDue, type Deps } from "../src/lib/agent/runtime.ts";
import { isSensitive } from "../src/lib/agent/think.ts";
import type { Agent, Change, Hypothesis, Solution, Sql } from "../src/lib/agent/types.ts";

// Runs the real loop against a real Postgres in memory. Only the web and the AI are stand-ins.
const pg = new PGlite();
const sql: Sql = async <T>(text: string, params: unknown[] = []) => (await pg.query(text, params)).rows as T[];
let owner = "";
before(async () => {
  await pg.exec(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
  [{ id: owner }] = await sql<{ id: string }>("insert into users (email, name) values ('a@example.com', 'A') returning id");
});

const make = async (a: Partial<Agent>) => (await sql<Agent>("insert into agents (owner, name, objective, challenge, log, sample, ai) values ($1, 'Test', $2, $3, $4, $5, $6) returning *", [owner, a.objective ?? "Test", a.challenge ?? "intel", a.log ?? "", a.sample ?? false, a.ai ?? "rules"]))[0];
const all = <T>(table: string, id: string) => sql<T>(`select * from ${table} where agent_id = $1 order by 1, 2`, [id]);
const web = (...rounds: Partial<Found>[][]): Collect => {
  let i = 0;
  return async () => ({ found: (rounds[i++] ?? []).map((f) => ({ source: "site.test", title: "Report", text: "", reliability: "B", credibility: 2, ...f })), seen: [] });
};
const rulesOnly = (collect: Collect): Deps => ({ sql, collect, askWith: () => null });
const withAi = (collect: Collect, ...answers: object[]): Deps => {
  let i = 0;
  return { sql, collect, askWith: () => ({ provider: { id: "x", label: "Stand-in", model: "none" }, ask: async () => JSON.stringify(answers[i++] ?? {}) }) };
};
const verdicts = async (id: string) => Object.fromEntries((await all<Hypothesis>("agent_hypotheses", id)).map((h) => [h.key, h.verdict]));
const solutions = async (id: string) => Object.fromEntries((await all<Solution>("agent_solutions", id)).map((s) => [s.key, s]));

test("the attack agent changes its mind when the company's own records arrive", async () => {
  const agent = await make({ challenge: "respond", log: sampleLog, sample: true, objective: "What is safe to do?" });
  const deps = rulesOnly((a, q, known) => collect(a, q, { ...known, cves: [] }));
  assert.equal((await runAgent(deps, agent.id, "person")).status, "done");
  const first = await verdicts(agent.id);
  assert.deepEqual([first["claim-198.51.100.20"], first["claim-203.0.113.45"], first["explain-outsider"]], ["Not enough evidence", "Supported", "Supported"]);

  assert.equal((await runAgent(deps, agent.id, "person")).status, "done");
  assert.equal((await verdicts(agent.id))["claim-198.51.100.20"], "Contradicted");
  const done = await solutions(agent.id);
  assert.equal(done["block-203.0.113.45"].state, "ready");
  assert.notEqual(done["block-198.51.100.20"]?.state, "ready"); // The company's own backup server.
  const why = (await all<Change>("agent_changes", agent.id)).find((c) => c.what.includes('became "Contradicted"') && c.what.includes("198.51.100.20"));
  assert.match(why?.why ?? "", /S6 \(graded A1\) contradicts it/);
  assert.ok(Object.values(done).every((s) => s.decision === null)); // Only a person decides.

  const [{ briefing }] = await sql<Agent>("select * from agents where id = $1", [agent.id]);
  const check = checkCitations(briefing, (await all<{ n: number }>("agent_evidence", agent.id)).map((e) => `S${e.n}`));
  assert.deepEqual([check.unsourced, check.missing], [[], []]);
});

test("containing a real attack stays possible when the suspect changes", async () => {
  const agent = await make({ challenge: "respond", log: sampleLog, objective: "What is safe to do?" });
  await runAgent(rulesOnly(web([{ text: "203.0.113.45 belongs to a security testing firm, and it was authorised by Northgate Logistics for a test.", reliability: "A" }])), agent.id, "person");
  const [seen, done] = [await verdicts(agent.id), await solutions(agent.id)];
  assert.deepEqual([seen["explain-outsider"], seen["explain-normal"]], ["Contradicted", "Contradicted"]);
  assert.deepEqual([done["isolate-FILE-01"].state, done.preserve.state], ["ready", "ready"]);
  assert.notEqual(done["block-203.0.113.45"]?.state, "ready");
});

test("an approval is cancelled when new evidence turns against it", async () => {
  const agent = await make({ challenge: "verify", objective: "Patient data was stolen" });
  const deps = rulesOnly(web([{ text: "Patient data was stolen from the hospital." }], [{ text: "Patient data was not stolen, the hospital said.", reliability: "A", credibility: 1 }, { text: "Police confirmed that patient data was not stolen.", reliability: "A", credibility: 1 }, { text: "An audit found patient data was never stolen at all.", reliability: "A", credibility: 1 }]));
  await runAgent(deps, agent.id, "person");
  assert.equal((await solutions(agent.id)).use.state, "ready");
  await sql("update agent_solutions set decision = 'approved' where agent_id = $1 and key = 'use'", [agent.id]);
  await runAgent(deps, agent.id, "person");
  const { use, correct } = await solutions(agent.id);
  assert.deepEqual([use.state, use.decision, correct.state], ["withdrawn", null, "ready"]);
  assert.ok((await all<Change>("agent_changes", agent.id)).some((c) => c.what.includes("approval was cancelled")));
});

test("the AI's quotes are checked, and it cannot mark its own step as harmless", async () => {
  const agent = await make({ ai: "x", objective: "Which gang hit Harrow Freight?" });
  const deps = withAi(web([{ text: "Harrow Freight was hit by the Red Kite gang, police said on Monday." }]), { searches: ["harrow freight attack"] }, {
    hypotheses: [{ id: "N1", statement: "The Red Kite gang attacked Harrow Freight" }, { id: "N2", statement: "Calder Haulage paid a ransom" }],
    readings: [{ hypothesis: "N1", report: "S1", stance: "supports", quote: "Harrow Freight was hit by the Red Kite gang", reason: "Police said so." }, { hypothesis: "N2", report: "S1", stance: "supports", quote: "Calder Haulage paid two million", reason: "Invented." }],
    solutions: [{ title: "Block all Red Kite addresses", effect: "Stops them.", hypothesis: "N1", needs: "true", sensitive: false }],
  }, { answers: [{ n: 1, answer: "yes" }] });
  assert.equal((await runAgent(deps, agent.id, "person")).status, "done");
  const found = await all<Hypothesis>("agent_hypotheses", agent.id);
  assert.deepEqual(found.map((h) => [h.statement, h.verdict]), [["The Red Kite gang attacked Harrow Freight", "Supported"]]);
  const [step] = await all<Solution>("agent_solutions", agent.id);
  assert.deepEqual([step.sensitive, step.state, step.decision], [true, "ready", null]);
  assert.ok((await all<Change>("agent_changes", agent.id)).some((c) => c.kind === "rejected" && c.why.includes("not in S1")));
});

test("no AI step can act on the company's own address", async () => {
  const agent = await make({ ai: "x", challenge: "respond", log: sampleLog, objective: "What is safe to do?" });
  const deps = withAi(web([
    { text: "FILE-01 recorded 37 failed logins for svc_admin from 203.0.113.45 in one night.", reliability: "A" },
    { text: "198.51.100.20 is BACKUP-01, the off-site backup server owned by Northgate Logistics.", reliability: "A", credibility: 1 },
  ]), {}, {
    hypotheses: [{ id: "N1", statement: "Someone guessed the svc_admin password on FILE-01" }],
    readings: [{ hypothesis: "N1", report: "S1", stance: "supports", quote: "FILE-01 recorded 37 failed logins for svc_admin", reason: "Many failures." }],
    solutions: [{ title: "Cut off traffic to 198.51.100.20", effect: "Stops it.", hypothesis: "N1", needs: "true" }],
  }, { answers: [{ n: 1, answer: "yes" }] });
  await runAgent(deps, agent.id, "person");
  const step = (await all<Solution>("agent_solutions", agent.id)).find((s) => s.title.startsWith("Cut off"));
  assert.equal(step?.state, "held");
  assert.match(step?.why ?? "", /S2 shows that 198\.51\.100\.20 is a company system/);
});

test("a real quote that does not show the claim is thrown out", async () => {
  const agent = await make({ ai: "x" });
  const deps = withAi(web([{ text: "FILE-01 is missing the fix for a known weakness, the scan says." }]), { searches: ["file-01 weakness"] }, {
    hypotheses: [{ id: "N1", statement: "The attacker used the known weakness on FILE-01" }],
    readings: [{ hypothesis: "N1", report: "S1", stance: "supports", quote: "FILE-01 is missing the fix for a known weakness", reason: "It was open." }],
    solutions: [{ title: "Rebuild FILE-01", effect: "Removes it.", hypothesis: "N1", needs: "true" }],
  }, { answers: [{ n: 1, answer: "no" }] });
  await runAgent(deps, agent.id, "person");
  assert.deepEqual([await all("agent_hypotheses", agent.id), await all("agent_solutions", agent.id)], [[], []]);
  assert.ok((await all<Change>("agent_changes", agent.id)).some((c) => c.kind === "rejected" && c.why.includes("does not show this on its own")));
});

test("a weakness is only supported by evidence that names it", async () => {
  const agent = await make({});
  await runAgent(rulesOnly(web([
    { text: "CVE-2026-1111 is being exploited in attacks, the agency said." },
    { text: "Many flaws are being exploited in attacks by brokers. CVE-2026-2222 was fixed." },
  ])), agent.id, "person");
  const read = await sql<{ statement: string; evidence: number }>("select statement, evidence from agent_readings r join agent_hypotheses h on h.agent_id = r.agent_id and h.n = r.hypothesis where r.agent_id = $1 and stance = 'supports'", [agent.id]);
  assert.deepEqual(read, [{ statement: "CVE-2026-1111 is being exploited in attacks", evidence: 1 }]);
});

test("a broken AI answer falls back to rules, and the run still finishes", async () => {
  const agent = await make({ challenge: "verify", ai: "x", objective: "Patient data was stolen" });
  const deps: Deps = { ...withAi(web([{ text: "Patient data was stolen from the hospital." }])), askWith: () => ({ provider: { id: "x", label: "Stand-in", model: "none" }, ask: async () => "Sorry, no." }) };
  assert.equal((await runAgent(deps, agent.id, "person")).status, "done");
});

test("the schedule runs only active agents that are due, and never twice at once", async () => {
  await sql("update agents set status = 'stopped'");
  const [due, paused, later] = [await make({}), await make({}), await make({})];
  await sql("update agents set status = 'paused' where id = $1", [paused.id]);
  await sql("update agents set next_run_at = now() + interval '1 hour' where id = $1", [later.id]);
  let release = () => {};
  const wait = new Promise<void>((r) => (release = r));
  const slow = rulesOnly(async () => { await wait; return { found: [], seen: [] }; });
  const running = runDue(slow);
  await new Promise((r) => setTimeout(r, 50));
  assert.equal((await runAgent(slow, due.id, "person")).status, "busy");
  await sql("update agents set status = 'stopped' where id = $1", [due.id]); // Stopped by a person during the run.
  release();
  assert.deepEqual((await running).map((r) => r.status), ["ended"]);
  assert.equal((await sql<{ n: number }>("select count(*)::int as n from agent_runs where agent_id = any($1)", [[paused.id, later.id]]))[0].n, 0);
});

test("sites are graded by address, and look-alikes are not trusted", () => {
  assert.deepEqual(["www.ncsc.gov.uk", "bbc.co.uk", "ncsc.gov.uk.example.com", "notbbc.co.uk"].map((h) => gradeSite(h).reliability), ["A", "B", "F", "F"]);
  assert.deepEqual([isSensitive("Check the login logs"), isSensitive("Check and block the address"), isSensitive("Isolate FILE-01")], [false, true, true]);
});
