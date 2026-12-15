import { NextResponse } from "next/server";
import { createSessionCookie, sessionCookieName, sessionDuration } from "@/lib/firebase/session";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (typeof body?.idToken !== "string" || body.idToken.length > 10_000) {
      return NextResponse.json({ error: "A valid Firebase ID token is required." }, { status: 400 });
    }
    const session = await createSessionCookie(body.idToken);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(sessionCookieName, session, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(sessionDuration / 1000),
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Could not establish a secure session." }, { status: 401 });
  }
}
