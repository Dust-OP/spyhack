import "server-only";
import type { Sql } from "./types.ts";

// The app uses SpyHack's Neon database. Set LOCAL_DB=.data to use a private copy on your
// computer instead, so trying things out never touches the live data.

type Local = { query: (text: string, params?: unknown[]) => Promise<{ rows: unknown[] }> };
const shared = globalThis as { spyhackLocalDb?: Promise<Local> };

async function local(): Promise<Local> {
  const [{ PGlite }, { readFile }] = await Promise.all([import("@electric-sql/pglite"), import("node:fs/promises")]);
  const db = new PGlite(process.env.LOCAL_DB);
  await db.exec(await readFile(`${process.cwd()}/db/schema.sql`, "utf8"));
  return db;
}

export const isLocal = () => process.env.NODE_ENV !== "production" && !!process.env.LOCAL_DB;

export const sql: Sql = async <T>(text: string, params: unknown[] = []) => {
  if (isLocal()) return (await (await (shared.spyhackLocalDb ??= local())).query(text, params)).rows as T[];
  const { db } = await import("../auth/db");
  return (await db().query(text, params)) as T[];
};
