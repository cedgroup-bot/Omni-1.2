import { test } from "node:test";
import assert from "node:assert/strict";
import { hasRecentAuthentication } from "../src/lib/firebase/session-policy.mjs";

const NOW = 1_800_000_000_000;
const NOW_SECONDS = NOW / 1000;

test("accepts a recent authentication time", () => {
  assert.equal(hasRecentAuthentication(NOW_SECONDS - 30, NOW), true);
});

test("rejects authentication older than five minutes", () => {
  assert.equal(hasRecentAuthentication(NOW_SECONDS - 301, NOW), false);
});

test("rejects materially future authentication timestamps", () => {
  assert.equal(hasRecentAuthentication(NOW_SECONDS + 61, NOW), false);
});

test("allows small clock skew", () => {
  assert.equal(hasRecentAuthentication(NOW_SECONDS + 30, NOW), true);
});

test("rejects missing, malformed, non-finite, and non-positive timestamps", () => {
  for (const value of [undefined, null, "1800000000", NaN, Infinity, 0, -1]) {
    assert.equal(hasRecentAuthentication(value, NOW), false);
  }
});

test("rejects an invalid clock value", () => {
  assert.equal(hasRecentAuthentication(NOW_SECONDS, NaN), false);
});
