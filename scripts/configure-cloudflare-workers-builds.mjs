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
const expected = {
  root_directory: "/",
  build_command: "npm run cloudflare:build",
};
const productionDeploy = "npx @opennextjs/cloudflare deploy";
const previewDeploy = "npx wrangler preview";

const result = await cf(path, {
  method: "PATCH",
  body: JSON.stringify({
    production_settings: {
      ...expected,
      deploy_command: productionDeploy,
    },
    previews_base_config: {
      ...expected,
      deploy_command: previewDeploy,
    },
  }),
});

const production = result.production_settings || {};
const preview = result.previews_base_config || {};
const matches = (settings, deploy) =>
  settings.root_directory === expected.root_directory &&
  settings.build_command === expected.build_command &&
  settings.deploy_command === deploy;

if (!matches(production, productionDeploy)) {
  throw new Error("Cloudflare returned unexpected production Workers Builds settings.");
}
if (!matches(preview, previewDeploy)) {
  throw new Error("Cloudflare returned unexpected Preview Workers Builds settings.");
}

console.log(`Updated Workers Builds production and Preview commands for ${workerName}.`);
console.log(`Production build: ${production.build_command}`);
console.log(`Production deploy: ${production.deploy_command}`);
console.log(`Preview build: ${preview.build_command}`);
console.log(`Preview deploy: ${preview.deploy_command}`);
console.log(`Root: ${production.root_directory}`);
