import { NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const firebaseClientConfigured = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  );
  const firebaseAdminCredentialsPresent = Boolean(
    (process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY,
  );

  let firebaseAdminInitialized = false;
  try {
    adminAuth();
    firebaseAdminInitialized = true;
  } catch {
    // Do not expose credential parsing or runtime errors through a public endpoint.
  }

  const ok = firebaseClientConfigured && firebaseAdminCredentialsPresent && firebaseAdminInitialized;

  return NextResponse.json(
    {
      ok,
      service: "omni-1-2",
      checks: {
        firebaseClientConfigured,
        firebaseAdminCredentialsPresent,
        firebaseAdminInitialized,
      },
    },
    {
      status: ok ? 200 : 503,
      headers: { "Cache-Control": "no-store, max-age=0" },
    },
  );
}
