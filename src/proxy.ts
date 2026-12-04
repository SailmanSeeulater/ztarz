import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only (cookie present?). Pages and tRPC still verify the session.
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/", "/map", "/week", "/labs/:path*", "/notes/:path*", "/focus", "/drill", "/exams/:path*", "/progress/:path*", "/account/:path*", "/admin/:path*"] };
