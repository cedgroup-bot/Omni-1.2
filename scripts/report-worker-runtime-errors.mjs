import { readFileSync } from "node:fs";

const path = process.argv[2];
const redact = value => String(value ?? "")
  .replace(/(private_key|client_email|authorization|cookie|token)\s*[:=]\s*["']?[^,"'\s}]+/gi, "$1=[REDACTED]")
  .replace(/Bearer\s+\S+/gi, "Bearer [REDACTED]")
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[EMAIL REDACTED]");

let raw = "";
try { raw = readFileSync(path, "utf8"); } catch {
  console.error("No Cloudflare runtime log file was produced.");
  process.exit(0);
}
let count = 0;
for (const line of raw.split(/\r?\n/)) {
  if (!line.trim()) continue;
  let event;
  try { event = JSON.parse(line); } catch { continue; }
  const exceptions = Array.isArray(event.exceptions) ? event.exceptions : [];
  const errors = Array.isArray(event.logs) ? event.logs.filter(item => item?.level === "error") : [];
  if (!exceptions.length && !errors.length) continue;
  count++;
  console.error(JSON.stringify({
    timestamp: event.timestamp,
    exceptions: exceptions.map(item => ({
      name: redact(item.name),
      message: redact(item.message),
      stack: redact(item.stack),
    })),
    errorLogs: errors.map(item => ({
      message: redact(item.message),
      level: item.level,
    })),
  }, null, 2));
}
if (!count) console.log("No Worker exception/error events were captured during the smoke-test window.");
else console.log(`Captured ${count} Worker error event(s); request payloads and non-error logs were excluded.`);
