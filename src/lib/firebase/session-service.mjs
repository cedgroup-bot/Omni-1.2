import { hasRecentAuthentication } from "./session-policy.mjs";

export async function createSessionCookieWithAuth(auth, idToken, sessionDuration, nowMs = Date.now()) {
  const decoded = await auth.verifyIdToken(idToken, true);
  if (decoded.email_verified !== true) {
    throw new Error("Email verification is required.");
  }
  if (!hasRecentAuthentication(decoded.auth_time, nowMs)) {
    throw new Error("Recent sign-in required.");
  }
  return auth.createSessionCookie(idToken, { expiresIn: sessionDuration });
}

export async function getVerifiedUserWithAuth(auth, session) {
  if (!session) return null;
  try {
    return await auth.verifySessionCookie(session, true);
  } catch {
    return null;
  }
}
