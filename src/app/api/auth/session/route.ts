import { NextResponse } from "next/server";
import { createSessionCookie, sessionCookieName } from "@/lib/firebase/session";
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
    response.cookies.set(sessionCookieName, session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: session.expiresInSeconds,
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const reason = /signing certificate|temporarily unavailable/i.test(message)
      ? "FIREBASE_SIGNING_KEYS_UNAVAILABLE"
      : /email verification/i.test(message)
        ? "FIREBASE_EMAIL_NOT_VERIFIED"
        : /recent sign-in/i.test(message)
          ? "FIREBASE_RECENT_SIGN_IN_REQUIRED"
          : "FIREBASE_ID_TOKEN_REJECTED";
    console.error("[auth/session] ID-token verification failed", { reason });
    const status = reason === "FIREBASE_SIGNING_KEYS_UNAVAILABLE" ? 503 : 401;
    return NextResponse.json(
      { error: status === 503 ? "Authentication verification is temporarily unavailable." : "Could not establish a secure session." },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
