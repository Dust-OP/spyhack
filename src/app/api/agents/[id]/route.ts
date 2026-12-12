import { after, NextResponse, type NextRequest } from "next/server";
import { asReport } from "@/lib/read-file";
import { LinkError, readLink } from "@/lib/read-link";
import { CREDIBILITY } from "@/lib/agent/collect";
import { sql } from "@/lib/agent/db";
import { deps } from "@/lib/agent/deps";
import { fail, signedIn } from "@/lib/agent/guard";
import { runAgent, saveEvidence } from "@/lib/agent/runtime";
import type { Agent, Solution } from "@/lib/agent/types";
import type { Reliability } from "@/lib/case";

export const maxDuration = 300;
const RUNS_PER_DAY = 60;

/** The agent, only if this person owns it. */
async function own(request: NextRequest, params: Promise<{ id: string }>) {
  const user = await signedIn(request);
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fail("No such agent.", 404);
  const [agent] = await sql<Agent>("select * from agents where id = $1 and owner = $2", [id, user.id]);
  return agent ?? fail("No such agent.", 404);
}

export async function GET(request: NextRequest, { params }: RouteContext<"/api/agents/[id]">) {
  const agent = await own(request, params);
  if (agent instanceof NextResponse) return agent;
  const get = (text: string) => sql(text, [agent.id]);
  const [runs, sources, evidence, hypotheses, readings, solutions, changes] = await Promise.all([
    get("select * from agent_runs where agent_id = $1 order by started_at desc limit 30"),
    get("select * from agent_sources where agent_id = $1 order by reliability, title"),
    get("select n, run_id, source, title, left(body, 600) as body, url, published, reliability, credibility, repeats, added_at from agent_evidence where agent_id = $1 order by n desc limit 100"),
    get("select * from agent_hypotheses where agent_id = $1 order by n"),
    get("select * from agent_readings where agent_id = $1 and stance in ('supports', 'contradicts') order by evidence"),
    get("select * from agent_solutions where agent_id = $1 order by state = 'withdrawn', state = 'held', n"),
    get("select * from agent_changes where agent_id = $1 order by id desc limit 300"),
  ]);
  const { log, ...rest } = agent;
  return NextResponse.json({ agent: { ...rest, logLines: log ? log.split("\n").length : 0 }, runs, sources, evidence, hypotheses, readings, solutions, changes });
}

export async function POST(request: NextRequest, { params }: RouteContext<"/api/agents/[id]">) {
  const agent = await own(request, params);
  if (agent instanceof NextResponse) return agent;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const note = (kind: string, item: string, what: string, why = "") => sql("insert into agent_changes (agent_id, kind, item, what, why) values ($1, $2, $3, $4, $5)", [agent.id, kind, item, what, why]);
  const ok = () => NextResponse.json({ ok: true });
  if (agent.status === "stopped") return fail("This agent was stopped. Its record is kept, but it cannot change.", 409);

  switch (body.do) {
    case "activate":
    case "pause":
    case "stop": {
      const status = { activate: "active", pause: "paused", stop: "stopped" }[body.do];
      if (status === agent.status) return ok();
      await sql("update agents set status = $2, next_run_at = case when $2 = 'active' then now() else next_run_at end where id = $1", [agent.id, status]);
      await note("person", "Agent", `Set to ${status}`, "A person chose this.");
      return ok();
    }
    case "run": {
      const [{ n }] = await sql<{ n: number }>("select count(*)::int as n from agent_runs r join agents a on a.id = r.agent_id where a.owner = $1 and r.cause = 'person' and r.started_at > now() - interval '1 day'", [agent.owner]);
      if (n >= RUNS_PER_DAY) return fail("You have reached today's limit for manual runs. Scheduled runs carry on.", 429);
      after(() => runAgent(deps, agent.id, "person"));
      return ok();
    }
    case "evidence": {
      const input = typeof body.text === "string" ? body.text.trim().slice(0, 12_000) : "";
      if (input.length < 10) return fail("Paste a link or some text.", 400);
      const isLink = /^https?:\/\/\S+$/i.test(input);
      let draft;
      try {
        draft = (isLink ? await readLink(input) : asReport({ title: input.split(/\s+/).slice(0, 8).join(" "), text: input })).drafts[0];
      } catch (error) {
        return fail(error instanceof LinkError ? error.message : "This page could not be read.", 422);
      }
      if (!draft) return fail("No text was found.", 422);
      const reliability = (typeof body.grade === "string" && /^[A-F]$/.test(body.grade) ? body.grade : "F") as Reliability;
      const n = await saveEvidence(sql, agent.id, { source: "Added by a person", title: draft.title, text: draft.text.slice(0, 12_000), url: draft.url, published: draft.published, reliability, credibility: CREDIBILITY[reliability] }, null);
      if (!n) return fail("The agent already has this text.", 409);
      await note("evidence", `S${n}`, `New evidence: ${draft.title}`, `Added by a person, graded ${reliability}${CREDIBILITY[reliability]}.`);
      // New evidence means everything is judged again. If a run is going, the next one starts as soon as it can.
      if (agent.status === "active") after(async () => {
        if ((await runAgent(deps, agent.id, "person")).status === "busy") await sql("update agents set next_run_at = now() where id = $1", [agent.id]);
      });
      return ok();
    }
    case "decide": {
      const decision = body.decision === "approved" || body.decision === "rejected" ? body.decision : null;
      // Only a step that is ready can be approved. The database checks it, not just the page.
      const [done] = await sql<Solution>("update agent_solutions set decision = $3, decided_at = now() where agent_id = $1 and n = $2 and ($3 is distinct from 'approved' or state = 'ready') returning *", [agent.id, Number(body.solution) || 0, decision]);
      if (!done) return fail("This step is on hold, so it cannot be approved.", 409);
      await note("decision", `A${done.n}`, `${done.title}: ${decision ?? "decision removed"}`, "A person decided. The app does not carry it out.");
      return ok();
    }
  }
  return fail("Unknown request.", 400);
}
