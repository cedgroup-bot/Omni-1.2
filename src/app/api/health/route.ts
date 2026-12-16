import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// These public Firebase web settings are also the safe client-side defaults in
// src/lib/firebase/client.ts. They are not credentials and must never be used
// as a substitute for Firebase Admin service-account secrets.
const PUBLIC_FIREBASE_CONFIG = {
  apiKey: "AIzaSyBOJ5aSo_5V9ONLUfLDjV2WmMbRs34OQt0",
  authDomain: "omni-1-4d3c7.firebaseapp.com",
  projectId: "omni-1-4d3c7",
  appId: "1:323075292006:web:3dc14f401558652f51a6a7",
};

export async function GET() {
  const firebaseClientConfigured = Boolean(
    (process.env.NEXT_PUBLIC_FIREBASE_API_KEY || PUBLIC_FIREBASE_CONFIG.apiKey) &&
    (process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || PUBLIC_FIREBASE_CONFIG.authDomain) &&
    (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || PUBLIC_FIREBASE_CONFIG.projectId) &&
    (process.env.NEXT_PUBLIC_FIREBASE_APP_ID || PUBLIC_FIREBASE_CONFIG.appId),
  );
  const firebaseAdminCredentialsPresent = Boolean(
    (process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || PUBLIC_FIREBASE_CONFIG.projectId) &&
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
