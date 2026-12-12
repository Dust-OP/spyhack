-- SpyHack's own accounts. Run with: node scripts/setup-db.mjs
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
