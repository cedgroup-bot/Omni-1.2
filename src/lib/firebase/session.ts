import "server-only";
import { cookies } from "next/headers";
import { verifyFirebaseIdToken } from "./id-token.mjs";
import { createVerifiedIdTokenSession, getVerifiedUserWithVerifier } from "./session-service.mjs";

const COOKIE_NAME = "__session";
const SESSION_DURATION = 60 * 60 * 1000;
const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "omni-1-2";
const verifyToken = (token: string) => verifyFirebaseIdToken(token, { projectId });

export async function getVerifiedUser() {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME)?.value;
  return getVerifiedUserWithVerifier(verifyToken, session);
}

export async function createSessionCookie(idToken: string) {
  const session = await createVerifiedIdTokenSession(verifyToken, idToken);
  return { token: session.token, expiresInSeconds: session.expiresInSeconds };
}

export const sessionCookieName = COOKIE_NAME;
export const sessionDuration = SESSION_DURATION;
