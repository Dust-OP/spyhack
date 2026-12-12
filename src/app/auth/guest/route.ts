import { NextResponse, type NextRequest } from "next/server";
import { GUEST_COOKIE, SESSION_SECONDS } from "@/lib/auth/config";

/** Opens the demo without an account. All of its data is made up, so nothing private is shown. */
export function POST(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/", request.nextUrl.origin), 303);
  response.cookies.set(GUEST_COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", path: "/", maxAge: SESSION_SECONDS });
  return response;
}
