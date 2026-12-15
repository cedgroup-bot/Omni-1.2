export interface FirebaseAdminAuthSession {
  verifyIdToken(idToken: string, checkRevoked?: boolean): Promise<{
    email_verified?: boolean;
    auth_time?: unknown;
  }>;
  createSessionCookie(idToken: string, options: { expiresIn: number }): Promise<string>;
  verifySessionCookie(sessionCookie: string, checkRevoked?: boolean): Promise<unknown>;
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
): Promise<unknown | null>;
