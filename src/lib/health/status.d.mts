export interface OmniHealthResult {
  ok: boolean;
  status: 200 | 503;
  checks: {
    firebaseProjectMatches: boolean;
    firebaseClientConfigured: boolean;
    firebaseAdminConfigured: boolean;
  };
  capabilities: {
    keylessFirebaseAuthenticationConfigured: boolean;
    privilegedFirestoreRoutesConfigured: boolean;
  };
}
export function evaluateOmniHealth(env?: Record<string, string | undefined>): OmniHealthResult;
