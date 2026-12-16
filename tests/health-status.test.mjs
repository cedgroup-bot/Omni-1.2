import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateOmniHealth } from "../src/lib/health/status.mjs";

const configured = {
  NEXT_PUBLIC_FIREBASE_API_KEY: "public-web-api-key",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "omni-1-2.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "omni-1-2",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:311213153427:web:test",
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "311213153427",
};

test("readiness is false when Firebase public web configuration is missing", () => {
  const result = evaluateOmniHealth({});
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
  assert.equal(result.checks.firebaseClientConfigured, false);
});

test("readiness rejects configuration accidentally pointing at another Firebase project", () => {
  const result = evaluateOmniHealth({
    ...configured,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "omni-1-4d3c7",
  });
  assert.equal(result.checks.firebaseProjectMatches, false);
  assert.equal(result.checks.firebaseClientConfigured, false);
  assert.equal(result.ok, false);
});

test("keyless Firebase core is ready without service-account secrets", () => {
  const result = evaluateOmniHealth(configured);
  assert.equal(result.checks.firebaseClientConfigured, true);
  assert.equal(result.checks.firebaseAuthDomainMatches, true);
  assert.equal(result.checks.firebaseSenderMatches, true);
  assert.equal(result.checks.firebaseAppIdMatches, true);
  assert.equal(result.capabilities.keylessFirebaseAuthenticationConfigured, true);
  assert.equal(result.capabilities.ownerScopedFirestoreRestConfigured, true);
  assert.equal(result.checks.firebaseAdminConfigured, false);
  assert.equal(result.capabilities.privilegedFirestoreRoutesConfigured, false);
  assert.equal(result.capabilities.aiGenerationEnabled, false);
  assert.equal(result.capabilities.usageAccountingEnabled, false);
  assert.equal(result.ok, true);
  assert.equal(result.status, 200);
});

test("readiness rejects stale Firebase Auth domain, sender ID and app ID", () => {
  const result = evaluateOmniHealth({
    ...configured,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "omni-1-4d3c7.firebaseapp.com",
    NEXT_PUBLIC_FIREBASE_APP_ID: "1:323075292006:web:old",
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "323075292006",
  });
  assert.equal(result.checks.firebaseProjectMatches, true);
  assert.equal(result.checks.firebaseAuthDomainMatches, false);
  assert.equal(result.checks.firebaseSenderMatches, false);
  assert.equal(result.checks.firebaseAppIdMatches, false);
  assert.equal(result.checks.firebaseClientConfigured, false);
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
});
