-- CyberSight's own accounts. Run with: node scripts/setup-db.mjs
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  picture text,
  google_id text unique,
  created_at timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);

-- One row per emailed code. Holds a keyed hash of the code, never the code itself.
create table if not exists login_codes (
  browser_hash text primary key,
  email text not null,
  code_hash text not null,
  client_hash text not null,
  tries int not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);
create index if not exists login_codes_created on login_codes (created_at);

-- Persistent agents. Each one keeps its own pools, so nothing is mixed between people.
create table if not exists agents (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references users (id) on delete cascade,
  name text not null,
  objective text not null,
  challenge text not null check (challenge in ('respond', 'verify', 'intel')),
  status text not null default 'active' check (status in ('active', 'paused', 'stopped')),
  every_minutes int not null default 60 check (every_minutes >= 15),
  ai text not null default 'rules',
  feeds jsonb not null default '[]',
  log text not null default '',
  sample boolean not null default false,
  briefing text not null default '',
  created_at timestamptz not null default now(),
  next_run_at timestamptz not null default now(),
  -- Set while a run is going, so two runs of one agent can never overlap.
  lease_until timestamptz
);
create index if not exists agents_due on agents (next_run_at) where status = 'active';

-- One row per pass through the loop.
create table if not exists agent_runs (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references agents (id) on delete cascade,
  cause text not null check (cause in ('schedule', 'person')),
  status text not null default 'running' check (status in ('running', 'done', 'failed', 'ended')),
  step text not null default 'Starting',
  ai text not null default 'rules',
  queries jsonb not null default '[]',
  summary text not null default '',
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists agent_runs_recent on agent_runs (agent_id, started_at desc);

create table if not exists agent_sources (
  agent_id uuid not null references agents (id) on delete cascade,
  key text not null,
  title text not null,
  reliability text not null,
  why text not null,
  found_by text not null,
  first_seen timestamptz not null default now(),
  last_checked timestamptz not null default now(),
  problem text,
  primary key (agent_id, key)
);

-- Shown as S1, S2 and so on. Never edited or deleted by a run.
create table if not exists agent_evidence (
  agent_id uuid not null references agents (id) on delete cascade,
  n int not null,
  run_id uuid references agent_runs (id) on delete set null,
  source text not null,
  title text not null,
  body text not null,
  url text,
  published text,
  reliability text not null,
  credibility int not null,
  -- The evidence this one only repeats, when that is already known.
  repeats int,
  hash text not null,
  added_at timestamptz not null default now(),
  primary key (agent_id, n),
  unique (agent_id, hash)
);

-- Shown as H1, H2 and so on.
create table if not exists agent_hypotheses (
  agent_id uuid not null references agents (id) on delete cascade,
  n int not null,
  key text not null,
  statement text not null,
  origin text not null check (origin in ('person', 'engine', 'explanation', 'ai')),
  verdict text not null default 'Not enough evidence',
  support real not null default 0,
  against real not null default 0,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (agent_id, n),
  unique (agent_id, key)
);

-- How each piece of evidence bears on each hypothesis. A missing row has not been read yet.
create table if not exists agent_readings (
  agent_id uuid not null references agents (id) on delete cascade,
  hypothesis int not null,
  evidence int not null,
  stance text not null,
  quote text not null default '',
  reason text not null default '',
  read_by text not null check (read_by in ('rules', 'ai')),
  primary key (agent_id, hypothesis, evidence)
);

create table if not exists agent_solutions (
  agent_id uuid not null references agents (id) on delete cascade,
  n int not null,
  key text not null,
  title text not null,
  effect text not null,
  hypothesis int,
  -- False when it only makes sense if the hypothesis is wrong, such as correcting a rumour.
  needs_true boolean not null default true,
  sensitive boolean not null default true,
  state text not null check (state in ('ready', 'held', 'withdrawn')),
  why text not null default '',
  decision text check (decision in ('approved', 'rejected')),
  decided_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (agent_id, n),
  unique (agent_id, key)
);

-- What changed in each run, and why. Rows are only ever added.
create table if not exists agent_changes (
  id bigint generated always as identity primary key,
  agent_id uuid not null references agents (id) on delete cascade,
  run_id uuid references agent_runs (id) on delete cascade,
  kind text not null,
  item text not null,
  what text not null,
  why text not null default '',
  at timestamptz not null default now()
);
create index if not exists agent_changes_recent on agent_changes (agent_id, id desc);
