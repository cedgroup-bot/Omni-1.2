import { readFileSync } from "node:fs";

const file = process.argv[2];
if (!file) throw new Error("Pass the JSON output file from wrangler secret list.");
const output = readFileSync(file, "utf8");
const required = ["FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY"];
const missing = required.filter((name) => !output.includes(name));

if (missing.length) {
  console.error("Missing required Cloudflare Worker secrets:", missing.join(", "));
  console.error("Add them to Worker omni-1-2 as encrypted secrets. Do not put service-account values in GitHub source files.");
  process.exit(1);
}

console.log("PASS: Firebase Admin service-account Worker secrets are configured.");
