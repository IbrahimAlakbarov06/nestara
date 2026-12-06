import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { auth } from "@/lib/auth";
import { safeNext } from "@/lib/validation/auth";

/**
 * Route guard (Node runtime).
 *  - Protected pages: optimistic cookie check, no DB call. Pages and Server Actions
 *    still verify the session for real (requireUser / requireViewer).
 *  - /login & /register: a stale cookie must not lock anyone out, so the session is
 *    verified before redirecting a signed-in user away.
 */
const PROTECTED = ["/messages", "/onboarding", "/account"];
const GUEST_ONLY = ["/login", "/register"];

const matches = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = !!getSessionCookie(request);

  if (!hasSession && matches(pathname, PROTECTED)) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  if (hasSession && matches(pathname, GUEST_ONLY) && (await auth.api.getSession({ headers: request.headers }))) {
    return NextResponse.redirect(new URL(safeNext(request.nextUrl.searchParams.get("next")), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/messages/:path*", "/onboarding/:path*", "/account/:path*", "/login", "/register"],
};
