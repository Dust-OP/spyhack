import { NextResponse, type NextRequest } from "next/server";
import { GUEST_COOKIE, SESSION_COOKIE } from "@/lib/auth/config";
import { LinkError, readLink } from "@/lib/read-link";

export const maxDuration = 15;

// A small brake for each server, so this cannot be used to fetch many pages quickly.
const recent: number[] = [];
const PER_MINUTE = 20;

export async function POST(request: NextRequest) {
  const fail = (problem: string, status: number) => NextResponse.json({ drafts: [], problem }, { status });
  if (!request.cookies.has(SESSION_COOKIE) && !request.cookies.has(GUEST_COOKIE)) return fail("Open the app first.", 401);
  // Only our own pages may call this, not a form or script on another site.
  if (request.headers.get("sec-fetch-site") !== "same-origin") return fail("This can only be used from the app.", 403);
  const now = Date.now();
  while (recent.length && now - recent[0] > 60_000) recent.shift();
  if (recent.length >= PER_MINUTE) return fail("Too many links at once. Wait a minute and try again.", 429);
  recent.push(now);

  const body: unknown = await request.json().catch(() => null);
  const url = (body as { url?: unknown } | null)?.url;
  if (typeof url !== "string" || url.length > 2000) return fail("This is not a web link.", 400);
  try {
    return NextResponse.json(await readLink(url.trim()));
  } catch (error) {
    if (error instanceof LinkError) return fail(error.message, 422);
    console.error("Reading a link failed:", error instanceof Error ? error.name : "unknown error");
    return fail("This page could not be read.", 500);
  }
}
