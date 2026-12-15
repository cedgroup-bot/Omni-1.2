import { NextResponse, type NextRequest } from "next/server";

// Firebase email action links are handled by the Firebase Auth action handler.
// This route only provides a safe fallback for old links.
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const next = url.searchParams.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/login";
  return NextResponse.redirect(new URL(safeNext, url.origin));
}
