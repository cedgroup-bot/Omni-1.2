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

/**
 * Accept application/json with optional valid media-type parameters, but not
 * lookalike types such as application/jsonp or text/application/json.
 * @param {Request} request
 */
export function hasJsonContentType(request) {
  const contentType = request.headers.get("content-type");
  if (!contentType) return false;

  const [mediaType, ...parameters] = contentType.split(";");
  if (mediaType.trim().toLowerCase() !== "application/json") return false;

  return parameters.every((parameter) => /^[\t ]*[!#$%&'*+.^_`|~0-9A-Za-z-]+[\t ]*=[\t ]*(?:[!#$%&'*+.^_`|~0-9A-Za-z-]+|"(?:[^"\\]|\\.)*")[\t ]*$/.test(parameter));
}
