import { NextResponse, type NextRequest } from "next/server";
import * as oidc from "openid-client";
import { authSettings, FLOW_COOKIE, FLOW_SECONDS } from "@/lib/auth/config";
import { provider } from "@/lib/auth/oidc";
import { seal } from "@/lib/auth/session";

export type Flow = { verifier: string; state: string; nonce: string };

/** Starts a sign-in with Google or email, then sends the person to the sign-in service. */
export async function POST(request: NextRequest) {
  const back = (error: string) => NextResponse.redirect(new URL(`/login?error=${error}`, request.nextUrl.origin), 303);
  if (!authSettings()) return back("setup");

  const form = await request.formData();
  const method = form.get("method");
  const email = String(form.get("email") ?? "").trim();
  if (method !== "google" && !/^\S+@\S+\.\S+$/.test(email)) return back("email");

  try {
    const flow: Flow = { verifier: oidc.randomPKCECodeVerifier(), state: oidc.randomState(), nonce: oidc.randomNonce() };
    const url = oidc.buildAuthorizationUrl(await provider(), {
      redirect_uri: new URL("/auth/callback", request.nextUrl.origin).href,
      scope: "openid profile email",
      code_challenge: await oidc.calculatePKCECodeChallenge(flow.verifier),
      code_challenge_method: "S256",
      state: flow.state,
      nonce: flow.nonce,
      // Always ask who is signing in, so people on a shared computer can switch account.
      prompt: "login",
      // Logto options: go straight to Google, or open the email form with the address filled in.
      ...(method === "google"
        ? { direct_sign_in: "social:google" }
        : { first_screen: method === "register" ? "identifier:register" : "identifier:sign_in", identifier: "email", login_hint: email }),
    });
    const response = NextResponse.redirect(url, 303);
    response.cookies.set(FLOW_COOKIE, await seal("login", flow, FLOW_SECONDS), {
      httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", path: "/auth", maxAge: FLOW_SECONDS,
    });
    return response;
  } catch (error) {
    console.error("Could not start sign-in:", error);
    return back("service");
  }
}
