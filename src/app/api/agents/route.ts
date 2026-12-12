import { after, NextResponse, type NextRequest } from "next/server";
import { sampleLog } from "@/lib/case";
import { parseLog } from "@/lib/detect";
import { isLocal, sql } from "@/lib/agent/db";
import { deps } from "@/lib/agent/deps";
import { fail, signedIn } from "@/lib/agent/guard";
import { providers } from "@/lib/agent/providers";
import { runAgent } from "@/lib/agent/runtime";
import { CHALLENGES, type Agent, type Challenge } from "@/lib/agent/types";

export const maxDuration = 300;
const MAX_AGENTS = 6;

export async function GET(request: NextRequest) {
  const user = await signedIn(request);
  if (user instanceof NextResponse) return user;
  const agents = await sql("select id, name, objective, challenge, status, every_minutes, ai, sample, next_run_at from agents where owner = $1 order by status = 'stopped', created_at desc", [user.id]);
  return NextResponse.json({ agents, providers: providers() });
}

export async function POST(request: NextRequest) {
  const user = await signedIn(request);
  if (user instanceof NextResponse) return user;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = (key: string, max: number) => (typeof body?.[key] === "string" ? (body[key] as string).trim().slice(0, max) : "");
  const challenge = text("challenge", 10) as Challenge;
  const objective = text("objective", 300);
  const sample = body?.sample === true && challenge === "respond";
  const log = sample ? sampleLog : challenge === "respond" ? text("log", 400_000) : "";
  const minutes = Number(body?.every);
  const ai = text("ai", 20);
  if (!Object.hasOwn(CHALLENGES, challenge)) return fail("Choose what the agent should do.", 400);
  if (objective.length < 8) return fail("Write the objective in a few words.", 400);
  if (log && !parseLog(log).events.length) return fail("No log lines could be read.", 400);
  const feeds = text("feeds", 2000).split(/\s+/).filter(Boolean).slice(0, 5);
  if (feeds.some((f) => !/^https?:\/\//i.test(f) || !URL.canParse(f))) return fail("Links must start with http:// or https://.", 400);
  const [{ n }] = await sql<{ n: number }>("select count(*)::int as n from agents where owner = $1 and status <> 'stopped'", [user.id]);
  if (n >= MAX_AGENTS) return fail(`You can have ${MAX_AGENTS} agents at once. Stop one first.`, 409);

  // Accounts live in the main database, so a private laptop copy has not met this person yet.
  if (isLocal()) await sql("insert into users (id, email, name) values ($1, $2, $3) on conflict do nothing", [user.id, user.email, user.name]);
  const [agent] = await sql<Agent>(
    "insert into agents (owner, name, objective, challenge, every_minutes, ai, feeds, log, sample) values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9) returning id",
    [user.id, text("name", 60) || CHALLENGES[challenge].title, objective, challenge, [15, 60, 360, 1440].includes(minutes) ? minutes : 60, providers().some((p) => p.id === ai) ? ai : "rules", JSON.stringify(feeds), log, sample]);
  after(() => runAgent(deps, agent.id, "person"));
  return NextResponse.json({ id: agent.id });
}
