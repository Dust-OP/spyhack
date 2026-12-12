import "server-only";
import { jwtVerify, SignJWT, type JWTPayload } from "jose";
import { cookies } from "next/headers";
import { authSettings, SESSION_COOKIE } from "./config";

export type User = { id: string; name: string; email: string; picture?: string };
type Use = "session" | "login";

/** Signs a cookie. `use` stops a login cookie from being accepted as a session. */
export async function seal(use: Use, payload: JWTPayload, seconds: number) {
  const settings = authSettings();
  if (!settings) throw new Error("Sign-in is not set up.");
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setAudience(use).setIssuedAt().setExpirationTime(`${seconds}s`).sign(settings.secret);
}

export async function unseal<T>(use: Use, token: string | undefined): Promise<(T & JWTPayload) | null> {
  const settings = authSettings();
  if (!settings || !token) return null;
  try {
    return (await jwtVerify<T>(token, settings.secret, { algorithms: ["HS256"], audience: use })).payload;
  } catch {
    return null;
  }
}

/** The signed-in person, or null for a guest. Call this wherever access matters; the proxy only checks that a cookie exists. */
export async function getUser(): Promise<User | null> {
  const s = await unseal<Omit<User, "id">>("session", (await cookies()).get(SESSION_COOKIE)?.value);
  return s?.sub ? { id: s.sub, name: s.name, email: s.email, picture: s.picture } : null;
}
