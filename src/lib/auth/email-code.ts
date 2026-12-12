import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import { sendCode } from "./mailer";

// The rules come from our earlier Wayrise app. The state lives in the database,
// because the live site runs as several copies that do not share memory.
const MAX_TRIES = 5;
const MAX_PER_ADDRESS_HOUR = 5;
const MAX_PER_CLIENT_HOUR = 30; // People on the same Wi-Fi share this.
const MAX_PER_DAY = 80; // Resend's free plan allows 100 a day, shared with Wayrise.

export type CodeProblem = "email" | "wait" | "many" | "busy" | "send" | "code" | "expired";

export function normEmail(input: unknown) {
  const email = String(input ?? "").trim().toLowerCase();
  return email.length <= 254 && /^[^\s@"<>()[\],;:\\]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email) ? email : null;
}

const keyed = (text: string) => createHmac("sha256", process.env.SESSION_SECRET!).update(text).digest("hex");
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const codeHash = (key: string, code: string) => keyed(`code|${key}|${code}`);

/** Emails a new code. It never says whether the address already has an account. */
export async function startCode(email: string, client: string): Promise<{ key: string } | { problem: CodeProblem }> {
  const sql = db();
  const key = randomBytes(24).toString("base64url");
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const from = keyed(`client|${client}`);

  // The lock makes requests take turns, so many at once cannot slip past the limits.
  // The row is saved before sending, so a failing mail service cannot be used to skip them either.
  const [, , counts, added] = await sql.transaction([
    sql`select pg_advisory_xact_lock(20261212)`,
    sql`delete from login_codes where created_at < now() - interval '1 day'`,
    sql`select
      count(*) filter (where email = ${email} and created_at > now() - interval '1 minute')::int as just_now,
      count(*) filter (where email = ${email} and created_at > now() - interval '1 hour')::int as address,
      count(*) filter (where client_hash = ${from} and created_at > now() - interval '1 hour')::int as client
      from login_codes`,
    sql`insert into login_codes (browser_hash, email, code_hash, client_hash, expires_at)
      select ${hash(key)}, ${email}, ${codeHash(key, code)}, ${from}, now() + interval '10 minutes'
      where (select count(*) from login_codes where email = ${email} and created_at > now() - interval '1 minute') = 0
        and (select count(*) from login_codes where email = ${email} and created_at > now() - interval '1 hour') < ${MAX_PER_ADDRESS_HOUR}
        and (select count(*) from login_codes where client_hash = ${from} and created_at > now() - interval '1 hour') < ${MAX_PER_CLIENT_HOUR}
        and (select count(*) from login_codes) < ${MAX_PER_DAY}
      returning browser_hash`,
  ]);
  if (!added.length) {
    const c = counts[0] as { just_now: number; address: number; client: number };
    if (c.address >= MAX_PER_ADDRESS_HOUR || c.client >= MAX_PER_CLIENT_HOUR) return { problem: "many" };
    return { problem: c.just_now ? "wait" : "busy" };
  }
  try {
    await sendCode(email, code);
  } catch (error) {
    console.error("Could not send a sign-in code:", error);
    return { problem: "send" };
  }
  return { key };
}

/** Returns the proved address. A code works once, in the browser that asked for it, with at most five tries. */
export async function checkCode(key: string, input: unknown): Promise<{ email: string } | { problem: CodeProblem }> {
  const sql = db();
  const id = hash(key);
  const code = String(input ?? "").replace(/\s+/g, "");
  // Count the try first, so many guesses at once still use up the limit.
  const rows = await sql`
    update login_codes set tries = tries + 1
    where browser_hash = ${id} and used_at is null and expires_at > now() and tries < ${MAX_TRIES}
    returning email, code_hash`;
  const row = rows[0] as { email: string; code_hash: string } | undefined;
  if (!row) return { problem: "expired" };
  if (!timingSafeEqual(Buffer.from(row.code_hash, "hex"), Buffer.from(codeHash(key, code), "hex"))) return { problem: "code" };
  const used = await sql`update login_codes set used_at = now() where browser_hash = ${id} and used_at is null returning email`;
  return used.length ? { email: row.email } : { problem: "expired" };
}
