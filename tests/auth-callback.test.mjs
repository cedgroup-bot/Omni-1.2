import test from "node:test";
import assert from "node:assert/strict";
import { getSafeRedirect } from "../src/lib/auth/safe-redirect.mjs";

const origin = "https://omni.example";

test("allows safe root-relative destinations", () => {
  assert.equal(getSafeRedirect("/dashboard", origin).href, "https://omni.example/dashboard");
  assert.equal(getSafeRedirect("/settings?tab=profile", origin).href, "https://omni.example/settings?tab=profile");
  assert.equal(getSafeRedirect("/dashboard#usage", origin).href, "https://omni.example/dashboard#usage");
});

test("falls back for external and protocol-relative destinations", () => {
  for (const value of ["https://evil.example", "//evil.example/path", "///evil.example", "https://omni.example.evil.test/"]) {
    assert.equal(getSafeRedirect(value, origin).href, "https://omni.example/dashboard", value);
  }
});

test("falls back for backslash-based and malformed destinations", () => {
  for (const value of ["\\\\evil.example", "/\\evil.example", "/dashboard\\\\@evil.example", "javascript:alert(1)", "", null]) {
    assert.equal(getSafeRedirect(value, origin).href, "https://omni.example/dashboard", String(value));
  }
});
