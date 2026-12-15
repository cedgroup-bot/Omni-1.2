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

  const verificationCode =
    verification.payload.oobCode ??
    (verification.payload.oobLink
      ? new URL(verification.payload.oobLink).searchParams.get("oobCode")
      : null);
  assert.ok(verificationCode, "Auth Emulator should return an email verification code");

  const applied = await authRequest("accounts:update", {
    oobCode: verificationCode,
    returnSecureToken: true,
  });
  assert.equal(applied.response.status, 200, JSON.stringify(applied.payload));
  assert.equal(applied.payload.emailVerified, true);

  const signIn = await authRequest("accounts:signInWithPassword", {
    email,
    password,
    returnSecureToken: true,
  });
  assert.equal(signIn.response.status, 200, JSON.stringify(signIn.payload));
  assert.equal(signIn.payload.emailVerified, true);
  assert.ok(signIn.payload.idToken);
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
