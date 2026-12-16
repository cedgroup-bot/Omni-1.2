import { NextResponse, type NextRequest } from "next/server";
import { sessionCookieName } from "@/lib/firebase/session";
import { hasTrustedRequestOrigin } from "@/lib/security/request-origin.mjs";

export async function POST(request: NextRequest) {
  if (!hasTrustedRequestOrigin(request)) {
    return NextResponse.json(
      { error: "Untrusted request origin." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const response = NextResponse.redirect(new URL("/login", request.url), { status: 303 });
  response.cookies.set(sessionCookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
