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

async function getOobCode(projectId, email, requestType) {
  const response = await fetch(`http://${authHost}/emulator/v1/projects/${projectId}/oobCodes`);
  assert.equal(response.status, 200, "Auth Emulator should expose its OOB-code inspection endpoint");
  const payload = await response.json();
  return payload.oobCodes?.find(
    (entry) => entry.email === email && entry.requestType === requestType,
  )?.oobCode;
}

test("Firebase Auth Emulator supports registration, verification, sign-in, and password reset", async () => {
  const email = `omni-${randomUUID()}@example.test`;
  const password = "Omni-emulator-test-2026!";
  const resetPassword = "Omni-reset-test-2026!";
  const projectId = process.env.GCLOUD_PROJECT || "demo-no-project";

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

  const verificationCode = await getOobCode(projectId, email, "VERIFY_EMAIL");
  assert.ok(verificationCode, "Auth Emulator should expose the verification code");
  const applied = await authRequest("accounts:update", { oobCode: verificationCode });
  assert.equal(applied.response.status, 200, JSON.stringify(applied.payload));

  const verifiedAccount = await authRequest("accounts:lookup", {
    idToken: registration.payload.idToken,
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

  const resetRequest = await authRequest("accounts:sendOobCode", {
    requestType: "PASSWORD_RESET",
    email,
  });
  assert.equal(resetRequest.response.status, 200, JSON.stringify(resetRequest.payload));
  const resetCode = await getOobCode(projectId, email, "PASSWORD_RESET");
  assert.ok(resetCode, "Auth Emulator should expose the password-reset code");

  const reset = await authRequest("accounts:resetPassword", {
    oobCode: resetCode,
    newPassword: resetPassword,
  });
  assert.equal(reset.response.status, 200, JSON.stringify(reset.payload));
  assert.equal(reset.payload.email, email);

  const signInWithNewPassword = await authRequest("accounts:signInWithPassword", {
    email,
    password: resetPassword,
    returnSecureToken: true,
  });
  assert.equal(signInWithNewPassword.response.status, 200, JSON.stringify(signInWithNewPassword.payload));
  assert.ok(signInWithNewPassword.payload.idToken);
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
