import "server-only";
import { db } from "./db";
import type { User } from "./session";

type Row = { id: string; name: string; email: string; picture: string | null };
const toUser = (r: Row): User => ({ id: r.id, name: r.name, email: r.email, picture: r.picture ?? undefined });

/** Call only with an address the person has proved is theirs. */
export async function signInWithEmail(email: string): Promise<User> {
  const rows = await db()`
    insert into users (email, name) values (${email}, ${email.split("@")[0]})
    on conflict (email) do update set last_login_at = now()
    returning id, name, email, picture`;
  return toUser(rows[0] as Row);
}

/** Google's ID is checked first, because it stays the same if the person changes their address. */
export async function signInWithGoogle(g: { id: string; email: string; name: string; picture: string | null }): Promise<User> {
  const sql = db();
  const known = await sql`
    update users set name = ${g.name}, picture = ${g.picture}, last_login_at = now()
    where google_id = ${g.id} returning id, name, email, picture`;
  if (known[0]) return toUser(known[0] as Row);
  const rows = await sql`
    insert into users (email, name, picture, google_id) values (${g.email}, ${g.name}, ${g.picture}, ${g.id})
    on conflict (email) do update set google_id = excluded.google_id, name = excluded.name, picture = excluded.picture, last_login_at = now()
    returning id, name, email, picture`;
  return toUser(rows[0] as Row);
}
