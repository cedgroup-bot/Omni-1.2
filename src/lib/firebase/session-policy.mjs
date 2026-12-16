const MAX_AUTH_AGE_SECONDS = 5 * 60;
const ALLOWED_CLOCK_SKEW_SECONDS = 60;

/**
 * Firebase auth_time must be present, recent, and not materially in the future.
 * @param {unknown} authTime
 * @param {number} nowMs
 */
export function hasRecentAuthentication(authTime, nowMs = Date.now()) {
  if (typeof authTime !== "number" || !Number.isFinite(authTime) || authTime <= 0) return false;
  if (!Number.isFinite(nowMs) || nowMs <= 0) return false;
  const nowSeconds = nowMs / 1000;
  return authTime <= nowSeconds + ALLOWED_CLOCK_SKEW_SECONDS &&
    nowSeconds - authTime <= MAX_AUTH_AGE_SECONDS;
}
