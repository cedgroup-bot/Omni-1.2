export interface SignOutResponse { ok: boolean }
export interface SignOutResult { clientSignedOut: boolean }
export function signOutEverywhere(input: {
  signOutClient: () => Promise<unknown>;
  clearServerSession: () => Promise<SignOutResponse>;
}): Promise<SignOutResult>;
