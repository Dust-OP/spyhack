import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { FLOW_COOKIE, FLOW_SECONDS, GUEST_COOKIE, SESSION_COOKIE, SESSION_SECONDS } from "./config";
import { seal, type User } from "./session";

const cookie = (request: NextRequest, maxAge: number) =>
  ({ httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", path: "/", maxAge }) as const;

export const goTo = (request: NextRequest, path: string) => NextResponse.redirect(new URL(path, request.nextUrl.origin), 303);

/** Forms on other websites must not be able to send emails or sign people in. */
export const fromOurSite = (request: NextRequest) => request.headers.get("origin") === request.nextUrl.origin;

export async function setFlow(request: NextRequest, response: NextResponse, flow: Record<string, string>) {
  response.cookies.set(FLOW_COOKIE, await seal("login", flow, FLOW_SECONDS), cookie(request, FLOW_SECONDS));
  return response;
}

export async function signedIn(request: NextRequest, user: User) {
  const response = goTo(request, "/");
  const { id, ...rest } = user;
  response.cookies.set(SESSION_COOKIE, await seal("session", { sub: id, ...rest }, SESSION_SECONDS), cookie(request, SESSION_SECONDS));
  response.cookies.delete(FLOW_COOKIE);
  response.cookies.delete(GUEST_COOKIE);
  return response;
}
