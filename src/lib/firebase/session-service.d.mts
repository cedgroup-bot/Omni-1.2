export interface LegacyDecodedToken {
  uid: string;
  email?: string;
  email_verified?: boolean;
  auth_time?: number;
  exp?: number;
  [claim: string]: unknown;
}

export interface FirebaseAdminAuthSession {
  verifyIdToken(idToken: string, checkRevoked?: boolean): Promise<LegacyDecodedToken>;
  createSessionCookie(idToken: string, options: { expiresIn: number }): Promise<string>;
  verifySessionCookie(sessionCookie: string, checkRevoked?: boolean): Promise<LegacyDecodedToken>;
}
export function createSessionCookieWithAuth(auth: FirebaseAdminAuthSession, idToken: string, sessionDuration: number, nowMs?: number): Promise<string>;
export function getVerifiedUserWithAuth(auth: FirebaseAdminAuthSession, session: string | undefined): Promise<LegacyDecodedToken | null>;
export interface KeylessSessionUser {
  uid: string;
  email?: string;
  email_verified: true;
  name?: string;
  [claim: string]: unknown;
}
export function createVerifiedIdTokenSession(verifyIdToken: (token: string) => Promise<Record<string, unknown>>, idToken: string, nowMs?: number): Promise<{token: string; expiresInSeconds: number; decoded: Record<string, unknown>}>;
export function getVerifiedUserWithVerifier(verifyIdToken: (token: string) => Promise<Record<string, unknown>>, session: string | undefined): Promise<KeylessSessionUser | null>;
