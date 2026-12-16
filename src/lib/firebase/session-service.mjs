import { hasRecentAuthentication } from "./session-policy.mjs";

export async function createVerifiedIdTokenSession(verifyIdToken, idToken, nowMs = Date.now()) {
  const decoded = await verifyIdToken(idToken);
  if (decoded.email_verified !== true) throw new Error("Email verification is required.");
  if (!hasRecentAuthentication(decoded.auth_time, nowMs)) throw new Error("Recent sign-in required.");
  const expiresInSeconds = Math.min(decoded.exp - Math.floor(nowMs / 1000), 60 * 60);
  if (expiresInSeconds <= 0) throw new Error("Firebase ID token has expired.");
  return { token: idToken, expiresInSeconds, decoded };
}

export async function getVerifiedUserWithVerifier(verifyIdToken, session) {
  if (!session) return null;
  try {
    const decoded = await verifyIdToken(session);
    if (decoded.email_verified !== true || typeof decoded.sub !== "string") return null;
    return { ...decoded, uid: decoded.sub, email_verified: true };
  } catch {
    return null;
  }
}
