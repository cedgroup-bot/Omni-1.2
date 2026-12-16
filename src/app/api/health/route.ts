import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// These public Firebase web settings are also the safe client-side defaults in
// src/lib/firebase/client.ts. They are not credentials and must never be used
// as a substitute for Firebase Admin service-account secrets.
const EXPECTED_FIREBASE_PROJECT_ID = "omni-1-2";

export async function GET() {
  const firebaseClientConfigured = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    (process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "omni-1-2.firebaseapp.com") &&
    (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || EXPECTED_FIREBASE_PROJECT_ID) === EXPECTED_FIREBASE_PROJECT_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  );
  const firebaseAdminCredentialsPresent = Boolean(
    (process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) === EXPECTED_FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY,
  );

  let firebaseAdminInitialized = false;
  try {
    const { adminAuth } = await import("@/lib/firebase/admin");
    adminAuth();
    firebaseAdminInitialized = true;
  } catch (error) {
    const diagnostic = error && typeof error === "object"
      ? error as { name?: unknown; code?: unknown; message?: unknown }
      : {};
    const message = typeof diagnostic.message === "string" ? diagnostic.message : "";
    const reason = /credentials are not configured/i.test(message)
      ? "FIREBASE_ADMIN_SECRETS_MISSING"
      : "FIREBASE_ADMIN_INITIALIZATION_FAILED";
    console.error("[health] Firebase Admin initialization failed", {
      reason,
      name: typeof diagnostic.name === "string" ? diagnostic.name : "UnknownError",
      code: typeof diagnostic.code === "string" ? diagnostic.code : undefined,
    });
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
