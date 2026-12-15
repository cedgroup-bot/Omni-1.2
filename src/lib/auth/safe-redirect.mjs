/**
 * Resolve a callback destination without permitting off-origin redirects.
 * @param {string | null} next
 * @param {string} origin
 * @returns {URL}
 */
export function getSafeRedirect(next, origin) {
  const fallback = new URL("/dashboard", origin);

  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.includes("\\")
  ) {
    return fallback;
  }

  try {
    const candidate = new URL(next, origin);
    return candidate.origin === origin ? candidate : fallback;
  } catch {
    return fallback;
  }
}
