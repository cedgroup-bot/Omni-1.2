const EXPECTED_FIREBASE_PROJECT_ID = "omni-1-2";

export function evaluateOmniHealth(env = {}) {
  const projectId = env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || EXPECTED_FIREBASE_PROJECT_ID;
  const firebaseProjectMatches = projectId === EXPECTED_FIREBASE_PROJECT_ID;
  const firebaseClientConfigured = Boolean(
    env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
    projectId &&
    env.NEXT_PUBLIC_FIREBASE_APP_ID &&
    env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID &&
    firebaseProjectMatches
  );

  // These credentials are still needed by the remaining Admin-SDK project,
  // conversation and AI data routes. They are intentionally not generated,
  // synthesized or bypassed when organization policy forbids service keys.
  const firebaseAdminConfigured = Boolean(
    (env.FIREBASE_PROJECT_ID || projectId) === EXPECTED_FIREBASE_PROJECT_ID &&
    env.FIREBASE_CLIENT_EMAIL &&
    env.FIREBASE_PRIVATE_KEY
  );

  const ready = firebaseClientConfigured && firebaseAdminConfigured;
  return {
    ok: ready,
    status: ready ? 200 : 503,
    checks: {
      firebaseProjectMatches,
      firebaseClientConfigured,
      firebaseAdminConfigured,
    },
    capabilities: {
      keylessFirebaseAuthenticationConfigured: firebaseClientConfigured,
      privilegedFirestoreRoutesConfigured: firebaseAdminConfigured,
    },
  };
}
