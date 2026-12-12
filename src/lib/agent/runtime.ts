import { createHash } from "node:crypto";
import { findEntities } from "../entities.ts";
import { buildBriefing } from "./briefing.ts";
import type { Collect, Found, Known, Seen } from "./collect.ts";
import type { Ask, Provider } from "./providers.ts";
import { applyDoubt, doubtPrompt, engineView, isSensitive, judge, ownSystem, plainSearches, prepare, readAnswer, readByRules, readPrompt, readSearches, searchPrompt, stateOf, SYSTEM_PROMPT, type Idea, type Seed } from "./think.ts";
import { asReport, type Agent, type EvidenceRow, type Hypothesis, type ReadingRow, type Run, type Solution, type Sql } from "./types.ts";

// One pass through the loop: discover, collect, hypothesise, evaluate, re-evaluate.
// Everything is kept in the database, so a run can stop anywhere and the next one
// carries on: a reading that is missing is simply evidence nobody has weighed yet.

export type Deps = { sql: Sql; collect: Collect; askWith: (id: string) => { provider: Provider; ask: Ask } | null; aiRunsPerDay?: number };
const LEASE = "6 minutes";
/** Evidence weighed in each run. The rest waits for the next one. */
const READ_AT_ONCE = 8;
const POOL = 60;
const MAX_AI_HYPOTHESES = 8;
const MAX_AI_SOLUTIONS = 8;

class Ended extends Error {}

export async function runAgent({ sql, collect, askWith, aiRunsPerDay = 100 }: Deps, agentId: string, cause: Run["cause"]): Promise<{ run?: string; status: Run["status"] | "busy" }> {
  // Only one run can hold the lease, so a click and the schedule cannot overlap.
  const [agent] = await sql<Agent>(
    `update agents set lease_until = now() + interval '${LEASE}' where id = $1 and status <> 'stopped'
     and ($2 = 'person' or (status = 'active' and next_run_at <= now())) and (lease_until is null or lease_until < now()) returning *`, [agentId, cause]);
  if (!agent) return { status: "busy" };
  await sql("update agent_runs set status = 'failed', summary = 'It stopped before it finished.', finished_at = now() where agent_id = $1 and status = 'running'", [agentId]);
  const [{ id: run }] = await sql<{ id: string }>("insert into agent_runs (agent_id, cause) values ($1, $2) returning id", [agentId, cause]);

  const change = (kind: string, item: string, what: string, why = "") => sql("insert into agent_changes (agent_id, run_id, kind, item, what, why) values ($1, $2, $3, $4, $5, $6)", [agentId, run, kind, item, what, why]);
  /** Shows progress, and stops if a person paused or stopped the agent meanwhile. */
  const step = async (text: string) => {
    const [now] = await sql<{ status: string }>("select status from agents where id = $1", [agentId]);
    if (!now || now.status === "stopped" || (now.status === "paused" && agent.status === "active")) throw new Ended();
    await sql("update agent_runs set step = $2 where id = $1", [run, text]);
  };
  const finish = async (status: Run["status"], summary: string) => {
    await sql("update agent_runs set status = $2, summary = $3, step = '', finished_at = now() where id = $1", [run, status, summary]);
    await sql("update agents set lease_until = null, next_run_at = now() + every_minutes * interval '1 minute' where id = $1", [agentId]);
    return { run, status };
  };

  try {
    const pools = async () => ({
      evidence: (await sql<EvidenceRow>("select * from agent_evidence where agent_id = $1 order by n desc limit $2", [agentId, POOL])).reverse(),
      hypotheses: await sql<Hypothesis>("select * from agent_hypotheses where agent_id = $1 order by n", [agentId]),
      solutions: await sql<Solution>("select * from agent_solutions where agent_id = $1 order by n", [agentId]),
    });
    let { evidence, hypotheses, solutions } = await pools();

    // The AI is optional. Without a key, or past the daily limit, the written rules do the work.
    let ai = agent.ai === "rules" ? null : askWith(agent.ai);
    if (agent.ai !== "rules" && !ai) await change("ai", "AI", "Worked by rules only", "The chosen AI provider has no key on this server.");
    if (ai) {
      const [{ used }] = await sql<{ used: number }>("select count(*)::int as used from agent_runs where ai <> 'rules' and started_at > now() - interval '1 day'");
      if (used >= aiRunsPerDay) { ai = null; await change("ai", "AI", "Worked by rules only", `The limit of ${aiRunsPerDay} AI runs a day was reached.`); }
    }
    if (ai) await sql("update agent_runs set ai = $2 where id = $1", [run, `${ai.provider.label}, ${ai.provider.model}`]);
    const ask = async (prompt: string) => {
      try { return await ai!.ask(SYSTEM_PROMPT, prompt); } catch (error) {
        console.error("AI call failed:", error instanceof Error ? error.name : "unknown error");
        await change("ai", "AI", "The AI did not answer", "The written rules did this step instead.");
        ai = null;
        return null;
      }
    };

    // 1. Discover.
    let queries: string[] = [];
    if (!agent.sample) {
      await step("Deciding what to look for");
      const past = (await sql<{ queries: string[] }>("select queries from agent_runs where agent_id = $1 order by started_at desc limit 6", [agentId])).flatMap((r) => r.queries);
      const answer = ai && (await ask(searchPrompt(agent, hypotheses, past)));
      if (answer) try { queries = readSearches(answer); } catch { await change("ai", "AI", "Its searches could not be read", "Plain searches were used instead."); }
      if (!queries.length) queries = plainSearches(agent, hypotheses);
      await sql("update agent_runs set queries = $2::jsonb where id = $1", [run, JSON.stringify(queries)]);
    }

    await step("Collecting evidence");
    const looked = new Set(evidence.filter((e) => e.source === "nvd.nist.gov").map((e) => e.title.split(": ")[1]));
    const named = [...new Set(evidence.flatMap((e) => findEntities(e.body).filter((x) => x.type === "vulnerability").map((x) => x.name)))];
    const urls = (await sql<{ url: string }>("select url from agent_evidence where agent_id = $1 and url is not null", [agentId])).map((e) => e.url);
    const known: Known = { urls: new Set(urls), cves: agent.challenge === "verify" ? [] : named.filter((c) => !looked.has(c)), sampleCount: evidence.filter((e) => e.source === "Northgate sample case").length };
    const { found, seen } = await collect(agent, queries, known);
    await step("Saving evidence");
    for (const s of seen) await saveSource(sql, agentId, s, change);
    let added = 0;
    for (const f of found) {
      const n = await saveEvidence(sql, agentId, f, run);
      if (n) { added++; await change("evidence", `S${n}`, `New evidence: ${f.title}`, `From ${f.source}, graded ${f.reliability}${f.credibility}.`); }
    }
    ({ evidence, hypotheses, solutions } = await pools());

    // 2. Hypotheses from our own engines, then from the AI.
    await step("Forming hypotheses");
    const reports = prepare(evidence.map(asReport));
    const view = engineView(agent, reports);
    for (const seed of view.seeds) if (!hypotheses.some((h) => h.key === seed.key)) await addHypothesis(sql, agentId, seed, change, seed.origin === "person" ? "This is the claim to check." : "Our detection and analysis rules raised it.");
    hypotheses = await sql<Hypothesis>("select * from agent_hypotheses where agent_id = $1 order by n", [agentId]);

    let readings = await sql<ReadingRow>("select * from agent_readings where agent_id = $1", [agentId]);
    const saveReading = (r: ReadingRow) => sql(
      `insert into agent_readings (agent_id, hypothesis, evidence, stance, quote, reason, read_by) values ($1, $2, $3, $4, $5, $6, $7)
       on conflict (agent_id, hypothesis, evidence) do update set stance = excluded.stance, quote = excluded.quote, reason = excluded.reason, read_by = excluded.read_by`,
      [agentId, r.hypothesis, r.evidence, r.stance, r.quote, r.reason, r.read_by]);
    const numberOf = (id: string) => Number(id.slice(1));
    const fresh = new Set<string>();
    const ideas: Idea[] = [...view.ideas];

    // The AI reads everything except what our engines already decide by exact names.
    const forAi = hypotheses.filter((h) => h.origin === "person" || h.origin === "ai");
    const unread = evidence.filter((e) => forAi.some((h) => !readings.some((r) => r.hypothesis === h.n && r.evidence === e.n && r.read_by === "ai")) || (!forAi.length && e.run_id === run));
    if (ai && unread.length) {
      const batch = unread.slice(-READ_AT_ONCE);
      await step(`Reading ${batch.length} ${batch.length === 1 ? "report" : "reports"}`);
      const given = reports.filter((r) => batch.some((e) => `S${e.n}` === r.id));
      const have = [...new Set([...solutions.map((s) => s.title), ...view.ideas.map((i) => i.title)])];
      const others = hypotheses.filter((h) => !forAi.includes(h));
      const answer = await ask(readPrompt(agent, forAi, given, have, others, view.top));
      let read: ReturnType<typeof readAnswer> | undefined;
      if (answer) try { read = readAnswer(answer, forAi, given, have, others); } catch { await change("ai", "AI", "Its answer could not be read", "The written rules read the evidence instead."); }
      if (read?.readings.length) {
        await step("Checking the AI's quotes");
        const doubt = await ask(doubtPrompt(read, forAi));
        try { read = applyDoubt(doubt ?? "", read); } catch {
          read = undefined;
          await change("ai", "AI", "Its readings could not be double-checked", "They were not used. The written rules read the evidence instead.");
        }
      }
      if (read) {
        for (const r of read.rejected) await change("rejected", "AI", `Turned down: ${r.what}`, r.why);
        const numbers = new Map(forAi.map((h) => [`H${h.n}`, h.n]));
        for (const seed of read.seeds) {
          if (hypotheses.filter((h) => h.origin === "ai").length >= MAX_AI_HYPOTHESES || hypotheses.some((h) => h.key === seed.key)) continue;
          const n = await addHypothesis(sql, agentId, seed, change, `The AI suggested it from ${[...new Set(read.readings.filter((r) => r.target === seed.id).map((r) => r.report))].join(", ")}.`);
          numbers.set(seed.id, n);
          hypotheses.push({ ...seed, n, verdict: "Not enough evidence", support: 0, against: 0, note: "", updated_at: "" });
        }
        for (const n of numbers.values()) for (const r of given) {
          const said = read.readings.find((x) => numbers.get(x.target) === n && x.report === r.id);
          await saveReading({ hypothesis: n, evidence: numberOf(r.id), stance: said?.stance ?? "unrelated", quote: said?.quote ?? "", reason: said?.reason ?? "", read_by: "ai" });
          if (said) fresh.add(`${n}|${numberOf(r.id)}`);
        }
        for (const idea of read.ideas) { const n = numbers.get(idea.hypothesis!); if (n) ideas.push({ ...idea, hypothesis: `#${n}` }); }
        readings = await sql<ReadingRow>("select * from agent_readings where agent_id = $1", [agentId]);
      }
    }

    // Rules read whatever is left. The AI's own hypotheses wait for the AI unless there is none.
    for (const h of hypotheses) {
      if (h.origin === "explanation") continue;
      for (const r of reports) {
        const e = numberOf(r.id);
        if (readings.some((x) => x.hypothesis === h.n && x.evidence === e)) continue;
        if (ai && h.origin !== "engine") continue;
        const row: ReadingRow = { hypothesis: h.n, evidence: e, ...readByRules(h.statement, r), reason: "", read_by: "rules" };
        await saveReading(row);
        readings.push(row);
        if (row.stance === "supports" || row.stance === "contradicts") fresh.add(`${h.n}|${e}`);
      }
    }

    // 3. Judge every hypothesis again against the whole pool, old and new.
    await step("Checking every hypothesis again");
    let moved = 0;
    for (const h of hypotheses) {
      const now = judge(h, reports, readings, view.top);
      const before = { ...h };
      Object.assign(h, now);
      const sameVerdict = before.verdict === now.verdict;
      if (sameVerdict && Math.abs(before.support - now.support) < 0.01 && Math.abs(before.against - now.against) < 0.01 && before.note === now.note) continue;
      await sql("update agent_hypotheses set verdict = $3, support = $4, against = $5, note = $6, updated_at = now() where agent_id = $1 and n = $2", [agentId, h.n, now.verdict, now.support, now.against, now.note]);
      if (sameVerdict && before.note === now.note) continue;
      if (!sameVerdict) moved++;
      const because = readings.filter((r) => r.hypothesis === h.n && fresh.has(`${h.n}|${r.evidence}`) && r.stance !== "unrelated" && r.stance !== "unclear")
        .map((r) => { const e = evidence.find((x) => x.n === r.evidence); return `S${r.evidence} (graded ${e?.reliability}${e?.credibility}) ${r.stance} it.`; });
      await change("hypothesis", `H${h.n}`, sameVerdict ? `${h.statement}: still "${now.verdict}"` : `${h.statement}: "${before.verdict}" became "${now.verdict}"`, [...because, now.note].join(" "));
    }

    // 4. Judge every solution again. An approval does not outlive the evidence behind it.
    await step("Checking every solution again");
    const held = new Map(view.ideas.map((i) => [i.key, i.held]));
    for (const idea of ideas) {
      const h = hypotheses.find((x) => x.key === idea.hypothesis || `#${x.n}` === idea.hypothesis);
      if (solutions.some((s) => s.key === idea.key)) continue;
      if (idea.key.startsWith("ai-") && solutions.filter((s) => s.key.startsWith("ai-") && s.state !== "withdrawn").length >= MAX_AI_SOLUTIONS) continue;
      const sensitive = idea.sensitive || isSensitive(idea.title);
      const { state, why } = stateOf({ needs_true: idea.needsTrue, sensitive }, h, idea.held ?? ownSystem(idea.title, reports));
      const [row] = await sql<Solution>(
        `insert into agent_solutions (agent_id, n, key, title, effect, hypothesis, needs_true, sensitive, state, why)
         select $1, coalesce(max(n), 0) + 1, $2, $3, $4, $5, $6, $7, $8, $9 from agent_solutions where agent_id = $1 returning *`,
        [agentId, idea.key, idea.title, idea.effect, h?.n ?? null, idea.needsTrue, sensitive, state, why]);
      solutions.push(row);
      await change("solution", `A${row.n}`, `New solution: ${row.title} (${LABEL[state]})`, why);
    }
    const gone = agent.challenge === "respond" && view.top ? new Set(view.ideas.map((i) => i.key)) : undefined;
    for (const s of solutions) {
      const dropped = gone && !s.key.startsWith("ai-") && !gone.has(s.key);
      const { state, why } = dropped ? { state: "withdrawn" as const, why: "The logs and reports no longer call for it." } : stateOf(s, hypotheses.find((h) => h.n === s.hypothesis), held.get(s.key) ?? ownSystem(s.title, reports));
      if (state === s.state && why === s.why) continue;
      const cancel = state !== "ready" && s.decision === "approved";
      await sql("update agent_solutions set state = $3, why = $4, updated_at = now(), decision = case when $5 then null else decision end, decided_at = case when $5 then null else decided_at end where agent_id = $1 and n = $2", [agentId, s.n, state, why, cancel]);
      if (state !== s.state) await change("solution", `A${s.n}`, `${s.title}: ${LABEL[s.state]} became ${LABEL[state]}${cancel ? ", and its approval was cancelled" : ""}`, why);
      Object.assign(s, { state, why }, cancel ? { decision: null } : {});
    }

    // 5. Write it up, with a source after each statement.
    await step("Writing the briefing");
    await sql("update agents set briefing = $2 where id = $1", [agentId, buildBriefing(agent, hypotheses, solutions, reports, readings, view.top)]);
    const summary = `${added} new ${added === 1 ? "report" : "reports"}. ${moved ? `${moved} ${moved === 1 ? "verdict" : "verdicts"} changed.` : "No verdict changed."}`;
    if (!added && !moved) await change("quiet", "Run", "Nothing new was found", queries.length ? `Searched for: ${queries.join("; ")}.` : "");
    return await finish("done", summary);
  } catch (error) {
    if (error instanceof Ended) return finish("ended", "A person paused or stopped the agent.");
    console.error("Agent run failed:", error instanceof Error ? error.message : "unknown error");
    return finish("failed", "Something went wrong. What was saved is kept, and the next run carries on.");
  }
}

const LABEL = { ready: "waiting for a person", held: "on hold", withdrawn: "withdrawn" };
type Note = (kind: string, item: string, what: string, why?: string) => Promise<unknown>;

async function addHypothesis(sql: Sql, agentId: string, seed: Seed, change: Note, why: string): Promise<number> {
  const [{ n }] = await sql<{ n: number }>("insert into agent_hypotheses (agent_id, n, key, statement, origin) select $1, coalesce(max(n), 0) + 1, $2, $3, $4 from agent_hypotheses where agent_id = $1 returning n", [agentId, seed.key, seed.statement, seed.origin]);
  await change("hypothesis", `H${n}`, `New hypothesis: ${seed.statement}`, why);
  return n;
}

async function saveSource(sql: Sql, agentId: string, s: Seen, change: Note) {
  const [row] = await sql<{ fresh: boolean }>(
    `insert into agent_sources (agent_id, key, title, reliability, why, found_by, problem) values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (agent_id, key) do update set last_checked = now(), problem = excluded.problem returning (xmax = 0) as fresh`,
    [agentId, s.key, s.title, s.reliability, s.why, s.found_by, s.problem ?? null]);
  if (row.fresh) await change("source", s.title, `New source, graded ${s.reliability}`, `${s.why}. Found by: ${s.found_by}.${s.problem ? ` Problem: ${s.problem}` : ""}`);
}

/** Adds evidence once. Returns its number, or nothing if the agent already has the same text. */
export async function saveEvidence(sql: Sql, agentId: string, f: Found, run: string | null): Promise<number | undefined> {
  const hash = createHash("sha256").update(f.text.toLowerCase().replace(/\s+/g, " ").trim()).digest("hex");
  const [row] = await sql<{ n: number }>(
    `insert into agent_evidence (agent_id, n, run_id, source, title, body, url, published, reliability, credibility, hash, repeats)
     select $1, coalesce(max(n), 0) + 1, $2, $3, $4, $5, $6, $7, $8, $9, $10, (select min(n) from agent_evidence where agent_id = $1 and title = $11)
     from agent_evidence where agent_id = $1 on conflict (agent_id, hash) do nothing returning n`,
    [agentId, run, f.source, f.title, f.text, f.url ?? null, f.published ?? null, f.reliability, f.credibility, hash, f.repeats ?? null]);
  return row?.n;
}

/** Starts every agent that is due. Called by the schedule. */
export async function runDue(deps: Deps, limit = 3) {
  const due = await deps.sql<{ id: string }>("select id from agents where status = 'active' and next_run_at <= now() and (lease_until is null or lease_until < now()) order by next_run_at limit $1", [limit]);
  return Promise.all(due.map((a) => runAgent(deps, a.id, "schedule")));
}
