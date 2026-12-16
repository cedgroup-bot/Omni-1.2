import { test } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("src");
const allowedLegacyModule = path.join(root, "lib/firebase/admin.ts");
const forbidden = [
  /from\\s+["']firebase-admin(?:\\/[^"']*)?["']/,
  /import\\s*\\(\\s*["']firebase-admin(?:\\/[^"']*)?["']\\s*\\)/,
  /from\\s+["']@\\/lib\\/firebase\\/admin["']/,
  /import\\s*\\(\\s*["']@\\/lib\\/firebase\\/admin["']\\s*\\)/,
];

async function sourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await sourceFiles(full));
    else if (/\\.(?:[cm]?[jt]sx?)$/.test(entry.name)) files.push(full);
  }
  return files;
}

test("Firebase Admin SDK is isolated to the quarantined legacy adapter", async () => {
  const files = await sourceFiles(root);
  const violations = [];
  for (const file of files) {
    if (file === allowedLegacyModule) continue;
    const content = await readFile(file, "utf8");
    if (forbidden.some(pattern => pattern.test(content))) {
      violations.push(path.relative(process.cwd(), file));
    }
  }
  assert.deepEqual(violations, [], "Remove all Firebase Admin SDK imports and legacy adapter imports from application routes and pages.");
});
