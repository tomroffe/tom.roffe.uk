import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// Convenience only: sends visitors with no session cookie to the login page.
// The real check is requireAdmin(), which every admin page and action runs.
// /admin/api is left out: it answers 401 itself, which autosave understands.
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/login", request.nextUrl));
}

export const config = {
  matcher: ["/admin", "/admin/((?!login|setup|link|api/).*)"],
};
