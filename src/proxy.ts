import { NextResponse, type NextRequest } from "next/server";

// Protected pages and APIs verify the Firebase session cookie on the server.
export function proxy(request: NextRequest) {
  void request;
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
