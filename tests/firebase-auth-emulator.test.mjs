import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";
const baseUrl = `http://${authHost}/identitytoolkit.googleapis.com/v1`;
const apiKey = "fake-api-key";

async function authRequest(method, body) {
  const response = await fetch(`${baseUrl}/${method}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json();
  return { response, payload };
}

test("Firebase Auth Emulator supports registration, verification, and sign-in", async () => {
  const email = `omni-${randomUUID()}@example.test`;
  const password = "Omni-emulator-test-2026!";

  const registration = await authRequest("accounts:signUp", {
    email,
    password,
    returnSecureToken: true,
  });
  assert.equal(registration.response.status, 200, JSON.stringify(registration.payload));
  assert.equal(registration.payload.email, email);
  assert.ok(registration.payload.idToken);

  const initialAccount = await authRequest("accounts:lookup", {
    idToken: registration.payload.idToken,
  });
  assert.equal(initialAccount.response.status, 200, JSON.stringify(initialAccount.payload));
  assert.equal(initialAccount.payload.users?.[0]?.emailVerified, false);

  const verification = await authRequest("accounts:sendOobCode", {
    requestType: "VERIFY_EMAIL",
    idToken: registration.payload.idToken,
  });
  assert.equal(verification.response.status, 200, JSON.stringify(verification.payload));

  // The Auth Emulator logs action links instead of returning the OOB code
  // from accounts:sendOobCode. Read the emulator-only OOB-code inspection API.
  const projectId = process.env.GCLOUD_PROJECT || "demo-no-project";
  const oobResponse = await fetch(
    `http://${authHost}/emulator/v1/projects/${projectId}/oobCodes`,
  );
  assert.equal(oobResponse.status, 200, "Auth Emulator should expose its OOB-code inspection endpoint");
  const oobPayload = await oobResponse.json();
  const verificationCode = oobPayload.oobCodes?.find(
    (entry) => entry.email === email && entry.requestType === "VERIFY_EMAIL",
  )?.oobCode;
  assert.ok(verificationCode, "Auth Emulator should expose the verification code for the registered account");

  const applied = await authRequest("accounts:update", {
    oobCode: verificationCode,
    returnSecureToken: true,
  });
  assert.equal(applied.response.status, 200, JSON.stringify(applied.payload));
  assert.ok(applied.payload.idToken);

  // Token responses do not consistently include emailVerified; verify the
  // authoritative account record through accounts:lookup instead.
  const verifiedAccount = await authRequest("accounts:lookup", {
    idToken: applied.payload.idToken,
  });
  assert.equal(verifiedAccount.response.status, 200, JSON.stringify(verifiedAccount.payload));
  assert.equal(verifiedAccount.payload.users?.[0]?.emailVerified, true);

  const signIn = await authRequest("accounts:signInWithPassword", {
    email,
    password,
    returnSecureToken: true,
  });
  assert.equal(signIn.response.status, 200, JSON.stringify(signIn.payload));
  assert.ok(signIn.payload.idToken);
  const signedInAccount = await authRequest("accounts:lookup", {
    idToken: signIn.payload.idToken,
  });
  assert.equal(signedInAccount.response.status, 200, JSON.stringify(signedInAccount.payload));
  assert.equal(signedInAccount.payload.users?.[0]?.emailVerified, true);
});

test("Firebase Auth Emulator rejects invalid credentials", async () => {
  const result = await authRequest("accounts:signInWithPassword", {
    email: `missing-${randomUUID()}@example.test`,
    password: "not-a-valid-password",
    returnSecureToken: true,
  });
  assert.equal(result.response.status, 400);
  assert.equal(result.payload.error?.message, "EMAIL_NOT_FOUND");
});
