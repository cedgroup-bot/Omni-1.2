/**
 * Require browser state-changing requests to originate from this exact site.
 * This is a CSRF defense for cookie-authenticated/session-establishing routes.
 * @param {Request} request
 */
export function hasTrustedRequestOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return false;

  try {
    if (new URL(origin).origin !== new URL(request.url).origin) return false;
  } catch {
    return false;
  }

  return request.headers.get("sec-fetch-site") !== "cross-site";
}
