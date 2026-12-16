import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { verifyFirebaseIdToken } from "../src/lib/firebase/id-token.mjs";

const PROJECT = "omni-1-2";
const NOW = 1_800_000_000_000;
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const signingKey = await crypto.subtle.importKey("spki", publicKey.export({ type: "spki", format: "der" }), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);

function base64url(value) { return Buffer.from(value).toString("base64url"); }
function makeToken(overrides = {}, key = privateKey) {
  const header = base64url(JSON.stringify({ alg: "RS256", kid: "test-key" }));
  const payload = base64url(JSON.stringify({
    iss: "https://securetoken.google.com/" + PROJECT, aud: PROJECT, sub: "account-a",
    iat: NOW / 1000 - 10, exp: NOW / 1000 + 3600, auth_time: NOW / 1000 - 20,
    email: "a@example.test", email_verified: true, ...overrides,
  }));
  const content = header + "." + payload;
  return content + "." + sign("RSA-SHA256", Buffer.from(content), key).toString("base64url");
}
const options = { projectId: PROJECT, nowMs: NOW, resolveSigningKey: async (kid) => { assert.equal(kid, "test-key"); return signingKey; } };

test("cryptographically verifies a real RS256-signed Firebase ID token", async () => {
  const claims = await verifyFirebaseIdToken(makeToken(), options);
  assert.equal(claims.sub, "account-a");
  assert.equal(claims.aud, PROJECT);
});
test("rejects a token whose signature was modified", async () => {
  const token = makeToken();
  const parts = token.split(".");
  const signature = Buffer.from(parts[2], "base64url");
  signature[0] ^= 0xff;
  parts[2] = signature.toString("base64url");
  await assert.rejects(verifyFirebaseIdToken(parts.join("."), options), /signature is invalid/);
});
test("rejects a token issued for a different Firebase project", async () => {
  await assert.rejects(verifyFirebaseIdToken(makeToken({ aud: "another-project" }), options), /another project/);
});
test("rejects expired tokens", async () => {
  await assert.rejects(verifyFirebaseIdToken(makeToken({ exp: NOW / 1000 - 120 }), options), /expired/);
});
test("rejects malformed and non-RS256 tokens", async () => {
  await assert.rejects(verifyFirebaseIdToken("not.a.jwt", options), /Invalid Firebase ID token/);
  const token = makeToken();
  const parts = token.split(".");
  parts[0] = base64url(JSON.stringify({ alg: "none", kid: "test-key" }));
  await assert.rejects(verifyFirebaseIdToken(parts.join("."), options), /Unsupported/);
});
test("rejects an invalid subject and future-issued token", async () => {
  await assert.rejects(verifyFirebaseIdToken(makeToken({ sub: "" }), options), /subject/);
  await assert.rejects(verifyFirebaseIdToken(makeToken({ iat: NOW / 1000 + 600 }), options), /issued-at/);
});

test("classifies signing-certificate network failures as temporary infrastructure errors", async () => {
  await assert.rejects(
    verifyFirebaseIdToken(makeToken(), {
      projectId: PROJECT,
      nowMs: NOW,
      fetch: async (_url, init) => {
        assert.equal(init.signal instanceof AbortSignal, true);
        throw new Error("network unavailable");
      },
    }),
    /signing certificates are temporarily unavailable/,
  );
});
