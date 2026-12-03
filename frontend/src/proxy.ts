import { NextResponse, type NextRequest } from "next/server";

/** Passthrough. Auth gates run in AppShell via Express `/auth/me` session cookie. */
export async function proxy(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static assets and images.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
