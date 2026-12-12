import { NextResponse, type NextRequest } from "next/server";
import * as oidc from "openid-client";
import { FLOW_COOKIE, GUEST_COOKIE, SESSION_COOKIE, SESSION_SECONDS } from "@/lib/auth/config";
import { provider } from "@/lib/auth/oidc";
import { seal, unseal } from "@/lib/auth/session";
import type { Flow } from "../login/route";

/** The sign-in service sends people back here with a one-time code. */
export async function GET(request: NextRequest) {
  const finish = (path: string) => {
    const response = NextResponse.redirect(new URL(path, request.nextUrl.origin), 303);
    response.cookies.set(FLOW_COOKIE, "", { path: "/auth", maxAge: 0 });
    return response;
  };
  const flow = await unseal<Flow>("login", request.cookies.get(FLOW_COOKIE)?.value);
  if (!flow) return finish("/login?error=expired");
  if (request.nextUrl.searchParams.get("error") === "access_denied") return finish("/login?error=cancelled");

  try {
    const url = new URL(`/auth/callback${request.nextUrl.search}`, request.nextUrl.origin);
    const tokens = await oidc.authorizationCodeGrant(await provider(), url, {
      pkceCodeVerifier: flow.verifier, expectedState: flow.state, expectedNonce: flow.nonce, idTokenExpected: true,
    });
    const claims = tokens.claims()!;
    const text = (key: string) => (typeof claims[key] === "string" ? (claims[key] as string) : "");
    const email = text("email");
    const picture = text("picture");
    const session = await seal("session", {
      sub: claims.sub, name: text("name") || text("username") || email.split("@")[0] || "Analyst", email,
      ...(picture.startsWith("https://") ? { picture } : {}),
    }, SESSION_SECONDS);
    const response = finish("/");
    response.cookies.set(SESSION_COOKIE, session, {
      httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", path: "/", maxAge: SESSION_SECONDS,
    });
    response.cookies.delete(GUEST_COOKIE);
    return response;
  } catch (error) {
    console.error("Could not finish sign-in:", error);
    return finish("/login?error=failed");
  }
}
