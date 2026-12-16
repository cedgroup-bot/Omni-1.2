import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

const projectId = "demo-omni-1-2";
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    firestore: { rules: await readFile("firestore.rules", "utf8") },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
});

after(async () => {
  await env.cleanup();
});

test("profiles are private and only the owner can create or update their profile", async () => {
  const alice = env.authenticatedContext("alice").firestore();
  const bob = env.authenticatedContext("bob").firestore();
  const profile = doc(alice, "profiles/alice");

  await assertSucceeds(setDoc(profile, {
    displayName: "Alice",
    bio: "Hello",
    updatedAt: serverTimestamp(),
  }));
  await assertSucceeds(getDoc(profile));
  await assertFails(getDoc(doc(bob, "profiles/alice")));
  await assertFails(setDoc(doc(bob, "profiles/alice"), {
    displayName: "Mallory",
    bio: "Not Alice",
  }));
  await assertSucceeds(updateDoc(profile, {
    displayName: "Alice Updated",
    updatedAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(profile, { admin: true }));
  await assertFails(deleteDoc(profile));
});

test("usage events require the exact validated schema and belong to the caller", async () => {
  const alice = env.authenticatedContext("alice").firestore();
  const bob = env.authenticatedContext("bob").firestore();
  const validEvent = {
    userId: "alice",
    provider: "openai",
    model: "gpt-test",
    statusCode: 200,
    inputCharacters: 42,
    createdAt: serverTimestamp(),
  };

  await assertSucceeds(setDoc(doc(alice, "usageEvents/event-1"), validEvent));
  await assertFails(setDoc(doc(bob, "usageEvents/forged"), {
    ...validEvent,
    userId: "alice",
  }));
  await assertFails(setDoc(doc(alice, "usageEvents/missing-status"), {
    userId: "alice",
    provider: "openai",
    model: "gpt-test",
    inputCharacters: 42,
    createdAt: serverTimestamp(),
  }));
  await assertFails(setDoc(doc(alice, "usageEvents/bad-status"), {
    ...validEvent,
    statusCode: "200",
  }));
  await assertFails(setDoc(doc(alice, "usageEvents/bad-provider"), {
    ...validEvent,
    provider: "unknown",
  }));
  await assertFails(setDoc(doc(alice, "usageEvents/extra-field"), {
    ...validEvent,
    prompt: "must never be stored",
  }));
  await assertFails(updateDoc(doc(alice, "usageEvents/event-1"), {
    statusCode: 500,
  }));
  await assertFails(deleteDoc(doc(alice, "usageEvents/event-1")));

  const ownEvents = await assertSucceeds(getDocs(query(
    collection(alice, "usageEvents"),
    where("userId", "==", "alice"),
  )));
  assert.equal(ownEvents.size, 1);
  await assertFails(getDocs(collection(bob, "usageEvents")));
});

test("unauthenticated users cannot access protected collections", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, "profiles/alice")));
  await assertFails(setDoc(doc(db, "usageEvents/anonymous"), {
    userId: "anonymous",
    provider: "openai",
    model: "gpt-test",
    statusCode: 200,
    inputCharacters: 1,
    createdAt: serverTimestamp(),
  }));
});

test("an admin custom claim does not grant access to another user's private data", async () => {
  const alice = env.authenticatedContext("alice").firestore();
  const claimedAdmin = env.authenticatedContext("operator", { admin: true }).firestore();
  await assertSucceeds(setDoc(doc(alice, "profiles/alice"), {
    displayName: "Alice",
    bio: "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }));
  await assertFails(getDoc(doc(claimedAdmin, "profiles/alice")));
  await assertFails(getDocs(collection(claimedAdmin, "usageEvents")));
});

test("AI conversations and message history cannot be accessed directly from browser clients", async () => {
  const alice = env.authenticatedContext("alice").firestore();
  const bob = env.authenticatedContext("bob").firestore();
  const anonymous = env.unauthenticatedContext().firestore();
  const conversation = {
    ownerUid: "alice",
    title: "Private conversation",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await assertFails(setDoc(doc(alice, "aiConversations/private-1234567890"), conversation));
  await assertFails(getDoc(doc(alice, "aiConversations/private-1234567890")));
  await assertFails(getDoc(doc(bob, "aiConversations/private-1234567890")));
  await assertFails(getDoc(doc(anonymous, "aiConversations/private-1234567890")));
  await assertFails(setDoc(doc(alice, "aiConversations/private-1234567890/messages/message-1"), {
    role: "assistant",
    content: "private",
    createdAt: serverTimestamp(),
  }));
});

test("project records cannot be accessed directly by browser clients", async () => {
  const alice = env.authenticatedContext("alice").firestore();
  const bob = env.authenticatedContext("bob").firestore();
  const anonymous = env.unauthenticatedContext().firestore();
  const project = { ownerUid: "alice", name: "Private project", description: "" };
  await assertFails(setDoc(doc(alice, "projects/private-project-123"), project));
  await assertFails(getDoc(doc(alice, "projects/private-project-123")));
  await assertFails(getDoc(doc(bob, "projects/private-project-123")));
  await assertFails(getDoc(doc(anonymous, "projects/private-project-123")));
  await assertFails(updateDoc(doc(alice, "projects/private-project-123"), { name: "Changed" }));
  await assertFails(deleteDoc(doc(alice, "projects/private-project-123")));
});

test("projects support owner-only REST-compatible CRUD rules", async () => {
  const alice = env.authenticatedContext("alice").firestore();
  const bob = env.authenticatedContext("bob").firestore();
  const anonymous = env.unauthenticatedContext().firestore();
  const aliceProject = doc(alice, "projects/alice-project-123456");
  const bobProject = doc(bob, "projects/bob-project-123456");
  const project = {
    ownerUid: "alice",
    name: "Alice private project",
    description: "Only Alice can access this.",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await assertSucceeds(setDoc(aliceProject, project));
  await assertSucceeds(getDoc(aliceProject));
  await assertFails(getDoc(doc(bob, "projects/alice-project-123456")));
  await assertFails(getDoc(doc(anonymous, "projects/alice-project-123456")));
  await assertFails(setDoc(bobProject, { ...project, ownerUid: "alice" }));
  await assertFails(updateDoc(aliceProject, { ownerUid: "bob" }));
  await assertSucceeds(updateDoc(aliceProject, {
    name: "Alice renamed project",
    updatedAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(doc(bob, "projects/alice-project-123456"), { name: "stolen" }));
  await assertSucceeds(deleteDoc(aliceProject));
  await assertFails(deleteDoc(doc(bob, "projects/alice-project-123456")));
  await assertFails(setDoc(doc(alice, "projects/invalid-project-123456"), {
    ...project,
    ownerUid: "bob",
  }));
});
