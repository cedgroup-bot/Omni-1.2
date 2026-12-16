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
  } catch (error) {
    // Log only a safe error classification. Never log ID tokens, cookies,
    // service-account fields, request bodies, or raw exception messages.
    const diagnostic = error && typeof error === "object"
      ? error as { name?: unknown; code?: unknown; message?: unknown }
      : {};
    const message = typeof diagnostic.message === "string" ? diagnostic.message : "";
    const reason = /credentials are not configured/i.test(message)
      ? "FIREBASE_ADMIN_SECRETS_MISSING"
      : /email verification/i.test(message)
        ? "FIREBASE_EMAIL_NOT_VERIFIED"
        : /recent sign-in/i.test(message)
          ? "FIREBASE_RECENT_SIGN_IN_REQUIRED"
          : "FIREBASE_SESSION_CREATION_FAILED";
    console.error("[auth/session] Session creation failed", {
      reason,
      name: typeof diagnostic.name === "string" ? diagnostic.name : "UnknownError",
      code: typeof diagnostic.code === "string" ? diagnostic.code : undefined,
    });
    const status = reason === "FIREBASE_ADMIN_SECRETS_MISSING" ? 503 : 401;
    return NextResponse.json(
      { error: status === 503 ? "Authentication service is not configured." : "Could not establish a secure session." },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
