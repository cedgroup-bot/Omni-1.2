import { test } from "node:test";
import assert from "node:assert/strict";
import { signOutEverywhere } from "../src/lib/firebase/signout.mjs";

test("logout clears Firebase client state and the HttpOnly server session", async () => {
  const calls = [];
  const result = await signOutEverywhere({
    signOutClient: async () => { calls.push("firebase-client"); },
    clearServerSession: async () => { calls.push("server-cookie"); return { ok: true }; },
  });
  assert.deepEqual(calls, ["firebase-client", "server-cookie"]);
  assert.deepEqual(result, { clientSignedOut: true });
});

test("logout reports failure instead of pretending the server session was cleared", async () => {
  let serverCalled = false;
  await assert.rejects(signOutEverywhere({
    signOutClient: async () => {},
    clearServerSession: async () => { serverCalled = true; return { ok: false }; },
  }), /server session could not be cleared/i);
  assert.equal(serverCalled, true);
});

test("logout still clears the server cookie when Firebase client sign-out fails", async () => {
  let serverCalled = false;
  const result = await signOutEverywhere({
    signOutClient: async () => { throw new Error("client SDK unavailable"); },
    clearServerSession: async () => { serverCalled = true; return { ok: true }; },
  });
  assert.equal(serverCalled, true);
  assert.deepEqual(result, { clientSignedOut: false });
});
