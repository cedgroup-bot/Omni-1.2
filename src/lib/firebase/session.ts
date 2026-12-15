import "server-only";
import { cookies } from "next/headers";
import { adminAuth } from "./admin";
import { createSessionCookieWithAuth, getVerifiedUserWithAuth } from "./session-service.mjs";

const COOKIE_NAME = "__session";
const SESSION_DURATION = 5 * 24 * 60 * 60 * 1000;

export async function getVerifiedUser() {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME)?.value;
  return getVerifiedUserWithAuth(adminAuth(), session);
}

export async function createSessionCookie(idToken: string) {
  return createSessionCookieWithAuth(adminAuth(), idToken, SESSION_DURATION);
}

export const sessionCookieName = COOKIE_NAME;
export const sessionDuration = SESSION_DURATION;
