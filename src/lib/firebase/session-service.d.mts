export interface KeylessSessionUser {
  uid: string;
  email?: string;
  email_verified: true;
  name?: string;
  [claim: string]: unknown;
}
export function createVerifiedIdTokenSession(verifyIdToken: (token: string) => Promise<Record<string, unknown>>, idToken: string, nowMs?: number): Promise<{token: string; expiresInSeconds: number; decoded: Record<string, unknown>}>;
export function getVerifiedUserWithVerifier(verifyIdToken: (token: string) => Promise<Record<string, unknown>>, session: string | undefined): Promise<KeylessSessionUser | null>;
