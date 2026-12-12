// Creates the login tables if they are missing. Safe to run again.
// Use: node --env-file=.env.local scripts/setup-db.mjs
import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
const schema = (await readFile(new URL("../db/schema.sql", import.meta.url), "utf8")).replace(/^--.*$/gm, "");
for (const statement of schema.split(";").map((s) => s.trim()).filter(Boolean)) await sql.query(statement);
console.log("Login tables are ready.");
