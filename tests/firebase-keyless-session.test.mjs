import { test } from "node:test";
import assert from "node:assert/strict";
import { createVerifiedIdTokenSession, getVerifiedUserWithVerifier } from "../src/lib/firebase/session-service.mjs";

const NOW = 1_800_000_000_000;
const claims = { sub: "account-a", email: "a@example.test", email_verified: true, auth_time: NOW / 1000 - 20, exp: NOW / 1000 + 3600 };

test("creates a short-lived session only after verified and recent token validation", async () => {
  const result = await createVerifiedIdTokenSession(async () => claims, "signed-token", NOW);
  assert.equal(result.token, "signed-token");
  assert.equal(result.expiresInSeconds, 3600);
});
test("rejects unverified email and stale authentication", async () => {
  await assert.rejects(createVerifiedIdTokenSession(async () => ({ ...claims, email_verified: false }), "token", NOW), /Email verification/);
  await assert.rejects(createVerifiedIdTokenSession(async () => ({ ...claims, auth_time: NOW / 1000 - 600 }), "token", NOW), /Recent sign-in/);
});
test("binds a valid cookie to the verified Firebase UID", async () => {
  const user = await getVerifiedUserWithVerifier(async () => claims, "cookie");
  assert.equal(user.uid, "account-a");
  assert.equal(user.email, "a@example.test");
  assert.equal(user.email_verified, true);
  assert.equal(user.sub, "account-a");
});
test("rejects absent and invalid cookies", async () => {
  assert.equal(await getVerifiedUserWithVerifier(async () => claims, undefined), null);
  assert.equal(await getVerifiedUserWithVerifier(async () => { throw new Error("bad token"); }, "bad"), null);
});
