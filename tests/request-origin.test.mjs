import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hasJsonContentType,
  hasTrustedRequestOrigin,
} from "../src/lib/security/request-origin.mjs";

const url = "https://omni.example/api/auth/session";
const signoutUrl = "https://omni.example/auth/signout";

test("allows a same-origin browser request", () => {
  const request = new Request(url, { headers: { origin: "https://omni.example", "sec-fetch-site": "same-origin" } });
  assert.equal(hasTrustedRequestOrigin(request), true);
});

test("rejects a cross-origin request", () => {
  const request = new Request(url, { headers: { origin: "https://attacker.example" } });
  assert.equal(hasTrustedRequestOrigin(request), false);
});

test("rejects missing and opaque origins", () => {
  assert.equal(hasTrustedRequestOrigin(new Request(url)), false);
  const opaque = new Request(url, { headers: { origin: "null" } });
  assert.equal(hasTrustedRequestOrigin(opaque), false);
});

test("rejects malformed origins", () => {
  const request = new Request(url, { headers: { origin: "not-an-origin" } });
  assert.equal(hasTrustedRequestOrigin(request), false);
});

test("rejects cross-site fetch metadata even with a forged matching Origin", () => {
  const request = new Request(url, { headers: { origin: "https://omni.example", "sec-fetch-site": "cross-site" } });
  assert.equal(hasTrustedRequestOrigin(request), false);
});

test("accepts application/json with a charset parameter", () => {
  const request = new Request(url, { headers: { "content-type": "Application/JSON; charset=utf-8" } });
  assert.equal(hasJsonContentType(request), true);
});

test("rejects missing, lookalike, and malformed JSON content types", () => {
  for (const contentType of [
    null,
    "application/jsonp",
    "text/application/json",
    "application/json; charset",
    "application/json; charset=utf-8; invalid",
  ]) {
    const headers = contentType === null ? {} : { "content-type": contentType };
    assert.equal(hasJsonContentType(new Request(url, { headers })), false, String(contentType));
  }
});

test("allows same-origin POST requests to the browser sign-out route", () => {
  const request = new Request(signoutUrl, {
    method: "POST",
    headers: { origin: "https://omni.example", "sec-fetch-site": "same-origin" },
  });
  assert.equal(hasTrustedRequestOrigin(request), true);
});

test("rejects cross-site POST requests to the browser sign-out route", () => {
  const request = new Request(signoutUrl, {
    method: "POST",
    headers: { origin: "https://attacker.example", "sec-fetch-site": "cross-site" },
  });
  assert.equal(hasTrustedRequestOrigin(request), false);
});
