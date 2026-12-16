const baseUrl = (process.env.PRODUCTION_URL || "https://omni-1-2.cedrickdavebausinbajar2.workers.dev").replace(/\/$/, "");

const failures = [];
const redact = value => String(value)
  .replace(/(private_key|client_email|authorization|cookie|token)\s*[:=]\s*["']?[^,"'\s}]+/gi, "$1=[REDACTED]")
  .replace(/Bearer\s+\S+/gi, "Bearer [REDACTED]")
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[EMAIL REDACTED]");

async function checkPage(path) {
  try {
    const response = await fetch(new URL(path, baseUrl), { redirect: "manual", signal: AbortSignal.timeout(15000) });
    const type = response.headers.get("content-type") || "";
    if (!response.ok || !type.includes("text/html")) {
      const body = redact((await response.text()).slice(0, 1200));
      console.error(JSON.stringify({ path, status: response.status, contentType: type, cfRay: response.headers.get("cf-ray"), body }, null, 2));
      failures.push(path + ": HTTP " + response.status);
      return;
    }
    console.log(`PASS ${path}: HTTP ${response.status}`);
  } catch (error) {
    console.error(`FAIL ${path}: ${redact(error instanceof Error ? error.message : error)}`);
    failures.push(path + ": request failed");
  }
}

async function checkHealth() {
  try {
    const response = await fetch(new URL("/api/health", baseUrl), {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const health = await response.json().catch(() => null);
    if (!response.ok || health?.ok !== true) {
      console.error("Firebase readiness failed:", JSON.stringify({
        status: response.status,
        checks: health?.checks ?? null,
        service: health?.service ?? null,
      }));
      failures.push("/api/health: Firebase readiness failed");
      return;
    }
    console.log("PASS /api/health: Firebase client configured and Admin SDK initialized");
  } catch (error) {
    console.error("FAIL /api/health:", redact(error instanceof Error ? error.message : error));
    failures.push("/api/health: request failed");
  }
}

for (const path of ["/", "/login", "/register", "/forgot-password"]) {
  await checkPage(path);
}
await checkHealth();

if (failures.length) {
  console.error("Production smoke-test failures:", failures.join("; "));
  process.exitCode = 1;
} else {
  console.log("All production smoke tests passed.");
}
