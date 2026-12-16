import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { deleteObject, getBytes, ref, uploadBytes } from "firebase/storage";

const projectId = "demo-omni-1-2";
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    storage: { rules: await readFile("storage.rules", "utf8") },
  });
});

after(async () => { await env.cleanup(); });

test("Storage objects are private to the matching Firebase UID", async () => {
  const alice = env.authenticatedContext("alice").storage();
  const bob = env.authenticatedContext("bob").storage();
  const anonymous = env.unauthenticatedContext().storage();
  const aliceFile = ref(alice, "users/alice/projects/project-a/file.txt");
  const payload = new Uint8Array([79, 77, 78, 73]);

  await assertSucceeds(uploadBytes(aliceFile, payload, { contentType: "text/plain" }));
  await assertSucceeds(getBytes(aliceFile));
  await assertFails(getBytes(ref(bob, "users/alice/projects/project-a/file.txt")));
  await assertFails(getBytes(ref(anonymous, "users/alice/projects/project-a/file.txt")));
  await assertFails(uploadBytes(ref(bob, "users/alice/projects/project-a/intrusion.txt"), payload, { contentType: "text/plain" }));
  await assertFails(uploadBytes(ref(alice, "users/bob/projects/project-a/intrusion.txt"), payload, { contentType: "text/plain" }));
  await assertFails(uploadBytes(ref(alice, "users/alice/projects/project-a/script.exe"), payload, { contentType: "application/x-msdownload" }));
  await assertSucceeds(deleteObject(aliceFile));
  await assert.rejects(getBytes(aliceFile), error => error?.code === "storage/object-not-found");
});

test("Storage rejects objects larger than 20 MB", async () => {
  const alice = env.authenticatedContext("alice").storage();
  const oversized = new Uint8Array(20 * 1024 * 1024 + 1);
  await assertFails(uploadBytes(
    ref(alice, "users/alice/projects/project-a/too-large.txt"),
    oversized,
    { contentType: "text/plain" },
  ));
});
