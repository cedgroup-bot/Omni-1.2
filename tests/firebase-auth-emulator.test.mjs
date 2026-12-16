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

  // The Auth Emulator exposes generated verification codes through this
  // emulator-only inspection endpoint rather than the sendOobCode response.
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
  });
  assert.equal(applied.response.status, 200, JSON.stringify(applied.payload));

  // accounts:update may return only the updated user record, not a fresh
  // ID token. The original token remains suitable for looking up this user.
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

test("two registered accounts receive distinct identities and cannot exchange identity tokens", async () => {
  const password = "Omni-emulator-test-2026!";
  const aliceEmail = `alice-${randomUUID()}@example.test`;
  const bobEmail = `bob-${randomUUID()}@example.test`;

  const [aliceRegistration, bobRegistration] = await Promise.all([
    authRequest("accounts:signUp", { email: aliceEmail, password, returnSecureToken: true }),
    authRequest("accounts:signUp", { email: bobEmail, password, returnSecureToken: true }),
  ]);
  assert.equal(aliceRegistration.response.status, 200, JSON.stringify(aliceRegistration.payload));
  assert.equal(bobRegistration.response.status, 200, JSON.stringify(bobRegistration.payload));
  assert.notEqual(aliceRegistration.payload.localId, bobRegistration.payload.localId);
  assert.ok(aliceRegistration.payload.idToken);
  assert.ok(bobRegistration.payload.idToken);

  const [aliceLookup, bobLookup] = await Promise.all([
    authRequest("accounts:lookup", { idToken: aliceRegistration.payload.idToken }),
    authRequest("accounts:lookup", { idToken: bobRegistration.payload.idToken }),
  ]);
  assert.equal(aliceLookup.response.status, 200);
  assert.equal(bobLookup.response.status, 200);
  assert.equal(aliceLookup.payload.users?.[0]?.localId, aliceRegistration.payload.localId);
  assert.equal(bobLookup.payload.users?.[0]?.localId, bobRegistration.payload.localId);
  assert.notEqual(aliceLookup.payload.users?.[0]?.localId, bobLookup.payload.users?.[0]?.localId);

  const aliceLogin = await authRequest("accounts:signInWithPassword", {
    email: aliceEmail, password, returnSecureToken: true,
  });
  const bobLogin = await authRequest("accounts:signInWithPassword", {
    email: bobEmail, password, returnSecureToken: true,
  });
  assert.equal(aliceLogin.response.status, 200);
  assert.equal(bobLogin.response.status, 200);
  assert.equal(aliceLogin.payload.localId, aliceRegistration.payload.localId);
  assert.equal(bobLogin.payload.localId, bobRegistration.payload.localId);
});
