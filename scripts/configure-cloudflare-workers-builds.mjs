const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const apiToken = process.env.CLOUDFLARE_BUILDS_API_TOKEN;
const workerName = process.env.CLOUDFLARE_WORKER_NAME || "omni-1-2";

if (!accountId || !apiToken) {
  throw new Error("Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_BUILDS_API_TOKEN.");
}

const base = "https://api.cloudflare.com/client/v4";
async function cf(path, options = {}) {
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const payload = await response.json();
  if (!response.ok || payload.success !== true) {
    const messages = (payload.errors || []).map((item) => item.message).join("; ");
    throw new Error(`Cloudflare API request failed (${response.status}): ${messages || "unknown API error"}`);
  }
  return payload.result;
}

const scripts = await cf(`/accounts/${accountId}/workers/scripts`);
const worker = scripts.find((item) => item.id === workerName);
if (!worker?.tag) {
  throw new Error(`Worker "${workerName}" was not found in this Cloudflare account.`);
}

const path = `/accounts/${accountId}/builds/workers/${worker.tag}`;
const result = await cf(path, {
  method: "PATCH",
  body: JSON.stringify({
    production_settings: {
      root_directory: "/",
      build_command: "npm run cloudflare:build",
      deploy_command: "npx wrangler deploy --config wrangler.jsonc",
    },
  }),
});

const settings = result.production_settings || {};
if (
  settings.build_command !== "npm run cloudflare:build" ||
  settings.deploy_command !== "npx wrangler deploy --config wrangler.jsonc" ||
  settings.root_directory !== "/"
) {
  throw new Error("Cloudflare accepted the update but returned unexpected production build settings.");
}

console.log(`Updated Workers Builds production commands for ${workerName}.`);
console.log(`Build: ${settings.build_command}`);
console.log(`Deploy: ${settings.deploy_command}`);
console.log(`Root: ${settings.root_directory}`);
