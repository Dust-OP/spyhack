import "server-only";

// Cookies and browser storage keep the old project name: renaming them would sign people out and lose saved reports.
export const SESSION_COOKIE = "spyhack_session";
/** Ties a sign-in to the browser that started it. */
export const FLOW_COOKIE = "spyhack_login";
export const GUEST_COOKIE = "spyhack_guest";
export const SESSION_SECONDS = 60 * 60 * 24 * 7;
export const FLOW_SECONDS = 60 * 10;

const env = process.env;

export function sessionSecret() {
  if (!env.SESSION_SECRET) return null;
  if (env.SESSION_SECRET.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
  return new TextEncoder().encode(env.SESSION_SECRET);
}

// Each way of signing in appears only when its settings exist, so the demo still runs without any.
export const emailReady = () => !!(env.SESSION_SECRET && env.DATABASE_URL && env.RESEND_API_KEY && env.MAIL_FROM);
export const googleReady = () => !!(env.SESSION_SECRET && env.DATABASE_URL && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

/** Test servers can stand in for Google and Resend on this computer, never on the live site. */
export const testUrl = (name: "GOOGLE_ISSUER" | "RESEND_URL") => (env.NODE_ENV === "production" ? undefined : env[name]);
