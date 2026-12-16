import type { DecodedIdToken } from "firebase-admin/auth";

export interface FirebaseAdminAuthSession {
  verifyIdToken(idToken: string, checkRevoked?: boolean): Promise<DecodedIdToken>;
  createSessionCookie(idToken: string, options: { expiresIn: number }): Promise<string>;
  verifySessionCookie(sessionCookie: string, checkRevoked?: boolean): Promise<DecodedIdToken>;
}
export function createSessionCookieWithAuth(auth: FirebaseAdminAuthSession, idToken: string, sessionDuration: number, nowMs?: number): Promise<string>;
export function getVerifiedUserWithAuth(auth: FirebaseAdminAuthSession, session: string | undefined): Promise<DecodedIdToken | null>;
export interface KeylessSessionUser {
  uid: string;
  email?: string;
  email_verified: true;
  name?: string;
  [claim: string]: unknown;
}
export function createVerifiedIdTokenSession(verifyIdToken: (token: string) => Promise<Record<string, unknown>>, idToken: string, nowMs?: number): Promise<{token: string; expiresInSeconds: number; decoded: Record<string, unknown>}>;
export function getVerifiedUserWithVerifier(verifyIdToken: (token: string) => Promise<Record<string, unknown>>, session: string | undefined): Promise<KeylessSessionUser | null>;
