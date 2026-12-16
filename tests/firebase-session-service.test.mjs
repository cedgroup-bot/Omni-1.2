import { test } from "node:test";
import assert from "node:assert/strict";
import { createSessionCookieWithAuth, getVerifiedUserWithAuth } from "../src/lib/firebase/session-service.mjs";

const NOW = 1_800_000_000_000;
const NOW_SECONDS = NOW / 1000;
const DURATION = 5 * 24 * 60 * 60 * 1000;

function createAuth(overrides = {}) {
  const calls = [];
  const auth = {
    async verifyIdToken(...args) {
      calls.push(["verifyIdToken", ...args]);
      return { email_verified: true, auth_time: NOW_SECONDS - 30, uid: "user-1", ...overrides.decoded };
    },
    async createSessionCookie(...args) {
      calls.push(["createSessionCookie", ...args]);
      return "signed-session-cookie";
    },
    async verifySessionCookie(...args) {
      calls.push(["verifySessionCookie", ...args]);
      if (overrides.verifySessionError) throw overrides.verifySessionError;
      return { uid: "user-1" };
    },
  };
  return { auth, calls };
}

test("legacy Admin-SDK adapter verifies revoked ID tokens before cookie creation", async () => {
  const { auth, calls } = createAuth();
  assert.equal(await createSessionCookieWithAuth(auth, "firebase-id-token", DURATION, NOW), "signed-session-cookie");
  assert.deepEqual(calls, [
    ["verifyIdToken", "firebase-id-token", true],
    ["createSessionCookie", "firebase-id-token", { expiresIn: DURATION }],
  ]);
});

test("legacy Admin-SDK adapter rejects revoked tokens, unverified email and stale authentication", async () => {
  const revoked = createAuth();
  revoked.auth.verifyIdToken = async () => { throw new Error("ID token revoked"); };
  await assert.rejects(createSessionCookieWithAuth(revoked.auth, "revoked", DURATION, NOW), /revoked/);
  await assert.rejects(createSessionCookieWithAuth(createAuth({ decoded: { email_verified: false } }).auth, "unverified", DURATION, NOW), /Email verification/);
  await assert.rejects(createSessionCookieWithAuth(createAuth({ decoded: { auth_time: NOW_SECONDS - 600 } }).auth, "stale", DURATION, NOW), /Recent sign-in/);
});

test("legacy Admin-SDK adapter verifies session cookies with revocation checking", async () => {
  const { auth, calls } = createAuth();
  assert.deepEqual(await getVerifiedUserWithAuth(auth, "session-cookie"), { uid: "user-1" });
  assert.deepEqual(calls, [["verifySessionCookie", "session-cookie", true]]);
});

test("legacy Admin-SDK adapter returns null for missing, invalid or revoked cookies", async () => {
  const missing = createAuth();
  assert.equal(await getVerifiedUserWithAuth(missing.auth, undefined), null);
  const invalid = createAuth({ verifySessionError: new Error("Cookie revoked") });
  assert.equal(await getVerifiedUserWithAuth(invalid.auth, "bad-cookie"), null);
});
