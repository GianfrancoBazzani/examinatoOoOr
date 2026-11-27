import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// A fast check only: is a session cookie present? It does not read the
// database. The session check of each page is the real check (spec 7.8).
export function proxy(request: NextRequest) {
  // A Server Action is a POST request to its page. It must get the answer
  // of the action, not a redirect.
  if (request.method !== "GET") return NextResponse.next();
  if (getSessionCookie(request)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const target = new URL("/sign-in", request.url);
  target.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(target);
}

export const config = {
  matcher: ["/exams/:path*", "/profile/:path*"],
};
