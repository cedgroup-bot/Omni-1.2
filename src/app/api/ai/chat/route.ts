import { NextResponse } from "next/server";
import { getVerifiedUser } from "@/lib/firebase/session";
import { hasJsonContentType, hasTrustedRequestOrigin } from "@/lib/security/request-origin.mjs";

export const dynamic = "force-dynamic";

/**
 * AI generation is intentionally unavailable in the zero-billing deployment.
 *
 * Do not re-enable this endpoint by setting an environment variable. A safe
 * implementation must first provide durable per-user rate limiting, server-
 * trusted usage accounting, and owner-checked message persistence without
 * requiring Firebase Admin credentials or allowing browser-forged messages.
 */
export async function POST(request: Request) {
  if (!hasTrustedRequestOrigin(request)) {
    return NextResponse.json({ error: "Untrusted request origin." }, { status: 403 });
  }
  if (!hasJsonContentType(request)) {
    return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
  }

  const user = await getVerifiedUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  return NextResponse.json(
    {
      error: "AI is currently unavailable in OMNI's zero-billing configuration.",
      code: "AI_DISABLED_ZERO_BILLING",
    },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}
