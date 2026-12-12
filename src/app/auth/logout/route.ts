import { NextResponse, type NextRequest } from "next/server";
import { GUEST_COOKIE, SESSION_COOKIE } from "@/lib/auth/config";

export function POST(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/login", request.nextUrl.origin), 303);
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete(GUEST_COOKIE);
  return response;
}
