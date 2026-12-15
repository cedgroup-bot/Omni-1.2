import "server-only";
import { cookies } from "next/headers";
import { adminAuth } from "./admin";
import { hasRecentAuthentication } from "./session-policy.mjs";

const COOKIE_NAME = "__session";
const SESSION_DURATION = 5 * 24 * 60 * 60 * 1000;

export async function getVerifiedUser() {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME)?.value;
  if (!session) return null;
  try {
    return await adminAuth().verifySessionCookie(session, true);
  } catch {
    return null;
  }
}

export async function createSessionCookie(idToken: string) {
  const decoded = await adminAuth().verifyIdToken(idToken, true);
  if (decoded.email_verified !== true) {
    throw new Error("Email verification is required.");
  }
  if (!hasRecentAuthentication(decoded.auth_time)) {
    throw new Error("Recent sign-in required.");
  }
  return adminAuth().createSessionCookie(idToken, { expiresIn: SESSION_DURATION });
}

export const sessionCookieName = COOKIE_NAME;
export const sessionDuration = SESSION_DURATION;
