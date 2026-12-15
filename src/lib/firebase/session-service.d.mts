import type { DecodedIdToken } from "firebase-admin/auth";

export interface FirebaseAdminAuthSession {
  verifyIdToken(idToken: string, checkRevoked?: boolean): Promise<DecodedIdToken>;
  createSessionCookie(idToken: string, options: { expiresIn: number }): Promise<string>;
  verifySessionCookie(sessionCookie: string, checkRevoked?: boolean): Promise<DecodedIdToken>;
}

export function createSessionCookieWithAuth(
  auth: FirebaseAdminAuthSession,
  idToken: string,
  sessionDuration: number,
  nowMs?: number,
): Promise<string>;

export function getVerifiedUserWithAuth(
  auth: FirebaseAdminAuthSession,
  session: string | undefined,
): Promise<DecodedIdToken | null>;
