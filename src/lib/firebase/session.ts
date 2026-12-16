import "server-only";
import { cookies } from "next/headers";
import { verifyFirebaseIdToken } from "./id-token.mjs";
import { createVerifiedIdTokenSession, getVerifiedUserWithVerifier } from "./session-service.mjs";

const COOKIE_NAME = "__session";
const SESSION_DURATION = 60 * 60 * 1000;
const verifyToken = (token: string) => verifyFirebaseIdToken(token, { projectId: "omni-1-2" });

export async function getVerifiedSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const user = await getVerifiedUserWithVerifier(verifyToken, token);
  return user ? { user, idToken: token } : null;
}

export async function getVerifiedUser() {
  const session = await getVerifiedSession();
  return session?.user ?? null;
}

export async function createSessionCookie(idToken: string) {
  const session = await createVerifiedIdTokenSession(verifyToken, idToken);
  return { token: session.token, expiresInSeconds: session.expiresInSeconds };
}

export const sessionCookieName = COOKIE_NAME;
export const sessionDuration = SESSION_DURATION;
