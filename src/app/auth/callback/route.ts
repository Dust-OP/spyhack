import type { NextRequest } from "next/server";
import * as oidc from "openid-client";
import { signInWithGoogle } from "@/lib/auth/accounts";
import { FLOW_COOKIE, googleReady } from "@/lib/auth/config";
import { normEmail } from "@/lib/auth/email-code";
import { google } from "@/lib/auth/google";
import { goTo, signedIn } from "@/lib/auth/respond";
import { unseal } from "@/lib/auth/session";

/** Google sends people back here with a one-time code. */
export async function GET(request: NextRequest) {
  const flow = await unseal<{ verifier?: string; state?: string; nonce?: string }>("login", request.cookies.get(FLOW_COOKIE)?.value);
  if (!googleReady() || !flow?.verifier || !flow.state || !flow.nonce) return goTo(request, "/login?error=expired");
  if (request.nextUrl.searchParams.get("error") === "access_denied") return goTo(request, "/login?error=cancelled");
  try {
    const url = new URL(`/auth/callback${request.nextUrl.search}`, request.nextUrl.origin);
    const tokens = await oidc.authorizationCodeGrant(await google(), url, {
      pkceCodeVerifier: flow.verifier, expectedState: flow.state, expectedNonce: flow.nonce, idTokenExpected: true,
    });
    const claims = tokens.claims()!;
    const email = normEmail(claims.email);
    // Without this check, someone could claim an address they do not own and open its account.
    if (!email || claims.email_verified !== true) return goTo(request, "/login?error=unverified");
    const picture = typeof claims.picture === "string" && claims.picture.startsWith("https://") ? claims.picture : null;
    const name = typeof claims.name === "string" && claims.name ? claims.name : email.split("@")[0];
    return await signedIn(request, await signInWithGoogle({ id: claims.sub, email, name, picture }));
  } catch (error) {
    console.error("Could not finish Google sign-in:", error);
    return goTo(request, "/login?error=failed");
  }
}
