import { test } from "node:test";
import assert from "node:assert/strict";
import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("src");
const forbidden = [
  /from\s+["']firebase-admin(?:\/[^"']*)?["']/,
  /import\s*\(\s*["']firebase-admin(?:\/[^"']*)?["']\s*\)/,
  /from\s+["']@\/lib\/firebase\/admin["']/,
  /import\s*\(\s*["']@\/lib\/firebase\/admin["']\s*\)/,
];

async function sourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await sourceFiles(full));
    else if (/\.(?:[cm]?[jt]sx?)$/.test(entry.name)) files.push(full);
  }
  return files;
}

test("Firebase Admin SDK is absent from application source and dependencies", async () => {
  const files = await sourceFiles(root);
  const violations = [];
  for (const file of files) {
    const content = await readFile(file, "utf8");
    if (forbidden.some(pattern => pattern.test(content))) violations.push(path.relative(process.cwd(), file));
  }
  const packageJson = JSON.parse(await readFile("package.json", "utf8"));
  const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
  assert.equal(packageJson.dependencies?.["firebase-admin"], undefined, "firebase-admin must not be a direct runtime dependency");
  assert.equal(lock.packages?.[""].dependencies?.["firebase-admin"], undefined, "lockfile root must not depend on firebase-admin");
  assert.equal(lock.packages?.["node_modules/firebase-admin"], undefined, "lockfile must not install firebase-admin");
  await assert.rejects(access(path.join(root, "lib/firebase/admin.ts")), { code: "ENOENT" });
  assert.deepEqual(violations, [], "No application source may import Firebase Admin SDK");
});

test("Firebase Storage remains disabled in the zero-billing project UI", async () => {
  const workspace = await readFile("src/app/projects/projects-workspace.tsx", "utf8");
  const files = await readFile("src/app/projects/project-files.tsx", "utf8");
  assert.doesNotMatch(workspace, /firebase\/storage|NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET/);
  assert.doesNotMatch(files, /firebase\/storage|uploadBytes|getStorage|listAll/);
  assert.match(files, /File uploads and downloads are disabled/);
});
