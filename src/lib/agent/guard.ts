import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { getUser, type User } from "../auth/session";

export const fail = (problem: string, status: number) => NextResponse.json({ problem }, { status });

/** Agents are private, so every request needs a real sign-in, and changes must come from our own pages. */
export async function signedIn(request: NextRequest): Promise<User | NextResponse> {
  if (request.method !== "GET" && request.headers.get("sec-fetch-site") !== "same-origin") return fail("This can only be used from the app.", 403);
  return (await getUser()) ?? fail("Log in to use agents. The demo without an account cannot run them.", 401);
}
