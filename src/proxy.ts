import { NextResponse, type NextRequest } from "next/server";

// Firebase session cookies are verified by the server on protected pages and APIs.
// Keep this proxy free of external auth SDK calls so public routes remain available
// while Firebase environment variables are being configured.
export function proxy(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
