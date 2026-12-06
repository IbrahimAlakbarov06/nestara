import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { studentProfile } from "@/lib/db/schema";
import { safeNext } from "@/lib/validation/auth";

/**
 * Route guard (Node runtime).
 *  - Protected pages: optimistic cookie check, no DB call. Pages and Server Actions
 *    still verify the session for real (requireUser / requireViewer).
 *  - Basics gate: a signed-in user who hasn't saved the required basics is sent to
 *    /onboarding from every protected page (one indexed lookup; Server Actions check
 *    the same thing via requireMember()).
 *  - /login & /register: a stale cookie must not lock anyone out, so the session is
 *    verified before redirecting a signed-in user away.
 */
const PROTECTED = ["/messages", "/onboarding", "/account", "/study-buddy/new"];
const NEEDS_BASICS = ["/messages", "/account", "/study-buddy/new"];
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

  if (hasSession && matches(pathname, NEEDS_BASICS)) {
    const session = await auth.api.getSession({ headers: request.headers });
    if (session && !(await hasBasics(session.user.id))) {
      const url = new URL("/onboarding", request.url);
      url.searchParams.set("next", pathname + search);
      return NextResponse.redirect(url);
    }
  }

  if (hasSession && matches(pathname, GUEST_ONLY) && (await auth.api.getSession({ headers: request.headers }))) {
    return NextResponse.redirect(new URL(safeNext(request.nextUrl.searchParams.get("next")), request.url));
  }

  return NextResponse.next();
}

async function hasBasics(userId: string) {
  const [p] = await db
    .select({ at: studentProfile.basicsCompletedAt })
    .from(studentProfile)
    .where(eq(studentProfile.userId, userId))
    .limit(1);
  return p?.at != null;
}

export const config = {
  matcher: ["/messages/:path*", "/onboarding/:path*", "/account/:path*", "/study-buddy/new", "/login", "/register"],
};
