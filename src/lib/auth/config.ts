import "server-only";

export const SESSION_COOKIE = "spyhack_session";
export const FLOW_COOKIE = "spyhack_login";
export const GUEST_COOKIE = "spyhack_guest";
export const SESSION_SECONDS = 60 * 60 * 24 * 7;
export const FLOW_SECONDS = 60 * 10;

/** Settings for the sign-in service. Null until all four are set, so the demo still runs without them. */
export function authSettings() {
  const { OIDC_ISSUER, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET, SESSION_SECRET } = process.env;
  if (!OIDC_ISSUER || !OIDC_CLIENT_ID || !OIDC_CLIENT_SECRET || !SESSION_SECRET) return null;
  if (SESSION_SECRET.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
  return { issuer: new URL(OIDC_ISSUER), clientId: OIDC_CLIENT_ID, clientSecret: OIDC_CLIENT_SECRET, secret: new TextEncoder().encode(SESSION_SECRET) };
}
