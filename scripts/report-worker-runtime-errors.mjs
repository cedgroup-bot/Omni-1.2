import { readFileSync } from "node:fs";

const path = process.argv[2];
let raw = "";
try {
  raw = readFileSync(path, "utf8");
} catch {
  console.error("No Cloudflare runtime log file was produced.");
  process.exit(0);
}

let eventCount = 0;
let exceptionCount = 0;
let errorLogCount = 0;

for (const line of raw.split(/\r?\n/)) {
  if (!line.trim()) continue;
  let event;
  try {
    event = JSON.parse(line);
  } catch {
    continue;
  }

  const exceptions = Array.isArray(event.exceptions) ? event.exceptions : [];
  const errors = Array.isArray(event.logs)
    ? event.logs.filter((item) => item?.level === "error")
    : [];
  if (!exceptions.length && !errors.length) continue;

  eventCount += 1;
  exceptionCount += exceptions.length;
  errorLogCount += errors.length;

  // Never print exception messages, stacks, request data, or arbitrary log text.
  const names = exceptions
    .map((item) => item?.name)
    .filter((name) => typeof name === "string" && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(name));

  console.error(JSON.stringify({
    timestamp: event.eventTimestamp ?? event.timestamp ?? null,
    exceptionNames: names,
    exceptionCount: exceptions.length,
    errorLogCount: errors.length,
  }));
}

if (!eventCount) {
  console.log("No Worker exception/error events were captured during the smoke-test window.");
} else {
  console.log(`Captured ${eventCount} Worker error event(s): ${exceptionCount} exception(s), ${errorLogCount} error log(s). Sensitive messages and stacks were excluded.`);
}
