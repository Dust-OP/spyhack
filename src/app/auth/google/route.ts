import { NextResponse, type NextRequest } from "next/server";
import * as oidc from "openid-client";
import { googleReady } from "@/lib/auth/config";
import { google } from "@/lib/auth/google";
import { fromOurSite, goTo, setFlow } from "@/lib/auth/respond";

/** Sends the person to Google to sign in. */
export async function POST(request: NextRequest) {
  if (!googleReady()) return goTo(request, "/login?error=setup");
  if (!fromOurSite(request)) return goTo(request, "/login?error=failed");
  try {
    const flow = { verifier: oidc.randomPKCECodeVerifier(), state: oidc.randomState(), nonce: oidc.randomNonce() };
    const url = oidc.buildAuthorizationUrl(await google(), {
      redirect_uri: new URL("/auth/callback", request.nextUrl.origin).href,
      scope: "openid profile email",
      code_challenge: await oidc.calculatePKCECodeChallenge(flow.verifier),
      code_challenge_method: "S256",
      state: flow.state,
      nonce: flow.nonce,
      prompt: "select_account",
    });
    return await setFlow(request, NextResponse.redirect(url, 303), flow);
  } catch (error) {
    console.error("Could not start Google sign-in:", error);
    return goTo(request, "/login?error=service");
  }
}
