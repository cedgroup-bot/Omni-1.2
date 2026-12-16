import { NextResponse } from "next/server";
import { createSessionCookie, sessionCookieName, sessionDuration } from "@/lib/firebase/session";
import { hasJsonContentType, hasTrustedRequestOrigin } from "@/lib/security/request-origin.mjs";

export async function POST(request: Request) {
  if (!hasTrustedRequestOrigin(request)) {
    return NextResponse.json({ error: "Untrusted request origin." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  if (!hasJsonContentType(request)) {
    return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const body = await request.json();
    if (typeof body?.idToken !== "string" || body.idToken.length === 0 || body.idToken.length > 10_000) {
      return NextResponse.json({ error: "A valid Firebase ID token is required." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }
    const session = await createSessionCookie(body.idToken);
    const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    response.cookies.set(sessionCookieName, session, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(sessionDuration / 1000),
    });
    return response;
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : "";
    const missingAdminCredentials = detail.includes("Firebase Admin credentials are not configured");
    const message = missingAdminCredentials
      ? "Server authentication is not configured. The deployment is missing Firebase Admin credentials."
      : "Could not establish a secure session. Check Firebase Admin configuration and try again.";
    return NextResponse.json({ error: message }, {
      status: missingAdminCredentials ? 503 : 401,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
