export function verifyFirebaseIdToken(token: string, options?: {
  projectId?: string;
  nowMs?: number;
  fetch?: typeof fetch;
  resolveSigningKey?: (kid: string) => Promise<CryptoKey> | CryptoKey;
}): Promise<Record<string, unknown> & { sub: string; exp: number; email_verified?: boolean }>;
