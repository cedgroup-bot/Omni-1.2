const baseUrl = (process.env.PRODUCTION_URL || "https://omni-1-2.cedrickdavebausinbajar2.workers.dev").replace(/\/$/, "");

async function checkPage(path) {
  const response = await fetch(new URL(path, baseUrl), { redirect: "manual" });
  if (!response.ok) {
    throw new Error(`${path} returned HTTP ${response.status}`);
  }
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/html")) {
    throw new Error(`${path} did not return HTML (content-type: ${type})`);
  }
  console.log(`PASS ${path}: HTTP ${response.status}`);
}

for (const path of ["/", "/login", "/register"]) {
  await checkPage(path);
}

const healthResponse = await fetch(new URL("/api/health", baseUrl), {
  headers: { Accept: "application/json" },
  cache: "no-store",
});
const health = await healthResponse.json().catch(() => null);
if (!healthResponse.ok || health?.ok !== true) {
  console.error("Production Firebase readiness check failed:", JSON.stringify(health));
  throw new Error("Firebase client/Admin runtime configuration is incomplete. Ensure FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY are configured as Worker secrets, and FIREBASE_PROJECT_ID is set (or NEXT_PUBLIC_FIREBASE_PROJECT_ID is configured).");
}
console.log("PASS /api/health: Firebase client is configured and Firebase Admin initialized.");
