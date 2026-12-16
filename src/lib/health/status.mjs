const EXPECTED_FIREBASE_PROJECT_ID = "omni-1-2";

export function evaluateOmniHealth(env = {}) {
  const projectId = env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || EXPECTED_FIREBASE_PROJECT_ID;
  const firebaseProjectMatches = projectId === EXPECTED_FIREBASE_PROJECT_ID;
  const firebaseAuthDomainMatches = env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN === "omni-1-2.firebaseapp.com";
  const firebaseSenderMatches = env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID === "311213153427";
  const firebaseAppIdMatches = typeof env.NEXT_PUBLIC_FIREBASE_APP_ID === "string"
    && env.NEXT_PUBLIC_FIREBASE_APP_ID.startsWith("1:311213153427:");
  const firebaseClientConfigured = Boolean(
    env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    firebaseAuthDomainMatches &&
    projectId &&
    firebaseAppIdMatches &&
    firebaseSenderMatches &&
    firebaseProjectMatches
  );

  // Core readiness covers keyless Firebase authentication only. AI generation
  // and trusted usage accounting remain explicitly disabled until secure,
  // durable server-side replacements are implemented.
  const ready = firebaseClientConfigured;
  return {
    ok: ready,
    status: ready ? 200 : 503,
    checks: {
      firebaseProjectMatches,
      firebaseAuthDomainMatches,
      firebaseSenderMatches,
      firebaseAppIdMatches,
      firebaseClientConfigured,
      firebaseAdminConfigured: false,
    },
    capabilities: {
      keylessFirebaseAuthenticationConfigured: firebaseClientConfigured,
      ownerScopedFirestoreRestConfigured: firebaseClientConfigured,
      privilegedFirestoreRoutesConfigured: false,
      aiGenerationEnabled: false,
      usageAccountingEnabled: false,
    },
  };
}
