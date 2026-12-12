import { NextResponse, type NextRequest } from "next/server";

/** Sends new visitors to the login page. This only checks that a cookie exists; getUser() checks that it is valid. */
export function proxy(request: NextRequest) {
  if (request.cookies.has("spyhack_session") || request.cookies.has("spyhack_guest")) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = { matcher: ["/", "/incidents/:path*", "/reports/:path*", "/evidence/:path*", "/how-ai-helps/:path*"] };
