import { NextResponse } from "next/server";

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
    const { adminAuth } = await import("@/lib/firebase/admin");
    adminAuth();
    firebaseAdminInitialized = true;
  } catch (error) {
    // Keep detailed diagnostics server-side; never return credential/error messages publicly.
    const diagnostic = error && typeof error === "object" ? error as { name?: unknown; code?: unknown } : {};
    console.error("[health] Firebase Admin initialization failed", {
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
