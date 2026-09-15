import { NextResponse, type NextRequest } from "next/server";

/**
 * Lightweight passthrough. Auth + onboarding gates live in AppShell (client)
 * against the Express `/auth/me` session cookie via `/backend` rewrite.
 */
export async function updateSession(_request: NextRequest) {
  return NextResponse.next();
}
