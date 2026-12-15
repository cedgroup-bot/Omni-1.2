import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createSessionCookieWithAuth,
  getVerifiedUserWithAuth,
} from "../src/lib/firebase/session-service.mjs";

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

test("creates a session only after a revocation-aware, verified, recent ID-token check", async () => {
  const { auth, calls } = createAuth();
  const cookie = await createSessionCookieWithAuth(auth, "firebase-id-token", DURATION, NOW);

  assert.equal(cookie, "signed-session-cookie");
  assert.deepEqual(calls, [
    ["verifyIdToken", "firebase-id-token", true],
    ["createSessionCookie", "firebase-id-token", { expiresIn: DURATION }],
  ]);
});

test("does not create a session when Firebase reports the ID token revoked or invalid", async () => {
  const { auth, calls } = createAuth();
  auth.verifyIdToken = async (...args) => {
    calls.push(["verifyIdToken", ...args]);
    throw new Error("ID token revoked");
  };

  await assert.rejects(
    createSessionCookieWithAuth(auth, "revoked-token", DURATION, NOW),
    /ID token revoked/,
  );
  assert.deepEqual(calls, [["verifyIdToken", "revoked-token", true]]);
});

test("rejects an email-unverified account without creating a session", async () => {
  const { auth, calls } = createAuth({ decoded: { email_verified: false } });
  await assert.rejects(
    createSessionCookieWithAuth(auth, "unverified-token", DURATION, NOW),
    /Email verification is required/,
  );
  assert.equal(calls.some(([name]) => name === "createSessionCookie"), false);
});

test("rejects stale and materially future authentication times", async () => {
  for (const authTime of [NOW_SECONDS - 301, NOW_SECONDS + 61]) {
    const { auth, calls } = createAuth({ decoded: { auth_time: authTime } });
    await assert.rejects(
      createSessionCookieWithAuth(auth, "old-or-future-token", DURATION, NOW),
      /Recent sign-in required/,
    );
    assert.equal(calls.some(([name]) => name === "createSessionCookie"), false);
  }
});

test("verifies session cookies with revocation checking enabled", async () => {
  const { auth, calls } = createAuth();
  const user = await getVerifiedUserWithAuth(auth, "session-cookie");
  assert.deepEqual(user, { uid: "user-1" });
  assert.deepEqual(calls, [["verifySessionCookie", "session-cookie", true]]);
});

test("returns null for missing, invalid, or revoked session cookies", async () => {
  const missing = createAuth();
  assert.equal(await getVerifiedUserWithAuth(missing.auth, undefined), null);
  assert.deepEqual(missing.calls, []);

  const invalid = createAuth({ verifySessionError: new Error("Cookie revoked") });
  assert.equal(await getVerifiedUserWithAuth(invalid.auth, "bad-cookie"), null);
  assert.deepEqual(invalid.calls, [["verifySessionCookie", "bad-cookie", true]]);
});
