const CERT_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const CLOCK_SKEW_SECONDS = 60;
let cachedCertificates;
let certificatesExpireAt = 0;

function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function decodeJsonPart(value) {
  try {
    const decoded = JSON.parse(new TextDecoder().decode(decodeBase64Url(value)));
    if (!decoded || typeof decoded !== "object" || Array.isArray(decoded)) {
      throw new Error("JWT segment must be a JSON object.");
    }
    return decoded;
  } catch {
    throw new Error("Invalid Firebase ID token.");
  }
}

function readDerElement(bytes, offset) {
  if (offset >= bytes.length) throw new Error("Malformed X.509 certificate.");
  const tag = bytes[offset];
  let cursor = offset + 1;
  if (cursor >= bytes.length) throw new Error("Malformed X.509 certificate.");
  let length = bytes[cursor++];
  if (length & 0x80) {
    const count = length & 0x7f;
    if (count === 0 || count > 4 || cursor + count > bytes.length) throw new Error("Malformed X.509 certificate.");
    length = 0;
    for (let index = 0; index < count; index += 1) length = length * 256 + bytes[cursor++];
  }
  const end = cursor + length;
  if (end > bytes.length) throw new Error("Malformed X.509 certificate.");
  return { tag, contentStart: cursor, end, next: end };
}

function extractSubjectPublicKeyInfo(certificateDer) {
  const certificate = readDerElement(certificateDer, 0);
  if (certificate.tag !== 0x30) throw new Error("Malformed X.509 certificate.");
  const tbs = readDerElement(certificateDer, certificate.contentStart);
  if (tbs.tag !== 0x30) throw new Error("Malformed X.509 certificate.");
  let cursor = tbs.contentStart;
  let field = readDerElement(certificateDer, cursor);
  if (field.tag === 0xa0) {
    cursor = field.next;
    field = readDerElement(certificateDer, cursor);
  }
  // serial, signature, issuer, validity and subject precede SubjectPublicKeyInfo.
  for (let index = 0; index < 5; index += 1) {
    cursor = field.next;
    field = readDerElement(certificateDer, cursor);
  }
  if (field.tag !== 0x30) throw new Error("X.509 certificate has no SubjectPublicKeyInfo.");
  return certificateDer.slice(cursor, field.next);
}

function pemToDer(pem) {
  const base64 = pem.replace(/-----BEGIN CERTIFICATE-----|-----END CERTIFICATE-----|\s/g, "");
  return decodeBase64Url(base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
}

async function importCertificate(pem) {
  const spki = extractSubjectPublicKeyInfo(pemToDer(pem));
  return crypto.subtle.importKey(
    "spki",
    spki,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
}

async function getSigningCertificates(fetchImpl = fetch) {
  const now = Date.now();
  if (cachedCertificates && now < certificatesExpireAt) return cachedCertificates;
  let response;
  try {
    response = await fetchImpl(CERT_URL, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    // A network outage or timeout is an infrastructure failure, not a bad
    // credential. The session route maps this stable message to HTTP 503.
    throw new Error("Firebase signing certificates are temporarily unavailable.");
  }
  if (!response.ok) throw new Error("Firebase signing certificates are temporarily unavailable.");
  let certificates;
  try {
    certificates = await response.json();
  } catch {
    throw new Error("Firebase signing certificate response is invalid.");
  }
  if (!certificates || typeof certificates !== "object" || Array.isArray(certificates)) {
    throw new Error("Firebase signing certificate response is invalid.");
  }
  const cacheControl = response.headers.get("cache-control") || "";
  const maxAge = Number(cacheControl.match(/max-age=(\d+)/i)?.[1] || 300);
  cachedCertificates = certificates;
  certificatesExpireAt = now + Math.max(60, Math.min(maxAge, 3600)) * 1000;
  return certificates;
}

export async function verifyFirebaseIdToken(token, options = {}) {
  if (typeof token !== "string" || token.length > 10_000) throw new Error("Invalid Firebase ID token.");
  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((part) => !part)) throw new Error("Invalid Firebase ID token.");
  const header = decodeJsonPart(parts[0]);
  const claims = decodeJsonPart(parts[1]);
  if (header.alg !== "RS256" || typeof header.kid !== "string") throw new Error("Unsupported Firebase ID token signature.");
  const projectId = options.projectId || "omni-1-2";
  const now = Math.floor((options.nowMs ?? Date.now()) / 1000);
  const issuer = "https://securetoken.google.com/" + projectId;
  if (claims.iss !== issuer || claims.aud !== projectId) throw new Error("Firebase ID token belongs to another project.");
  if (typeof claims.sub !== "string" || claims.sub.length === 0 || claims.sub.length > 128) throw new Error("Firebase ID token subject is invalid.");
  if (!Number.isFinite(claims.exp) || claims.exp <= now - CLOCK_SKEW_SECONDS) throw new Error("Firebase ID token has expired.");
  if (!Number.isFinite(claims.iat) || claims.iat > now + CLOCK_SKEW_SECONDS || claims.iat > claims.exp) throw new Error("Firebase ID token issued-at time is invalid.");
  if (!Number.isFinite(claims.auth_time) || claims.auth_time > now + CLOCK_SKEW_SECONDS || claims.auth_time > claims.exp) throw new Error("Firebase ID token authentication time is invalid.");

  let key;
  if (options.resolveSigningKey) {
    key = await options.resolveSigningKey(header.kid);
  } else {
    const certificates = await getSigningCertificates(options.fetch || fetch);
    const pem = certificates[header.kid];
    if (typeof pem !== "string") throw new Error("Firebase ID token signing key was not found.");
    key = await importCertificate(pem);
  }
  if (!key) throw new Error("Firebase ID token signing key was not found.");
  const signedContent = new TextEncoder().encode(parts[0] + "." + parts[1]);
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    decodeBase64Url(parts[2]),
    signedContent,
  );
  if (!valid) throw new Error("Firebase ID token signature is invalid.");
  return claims;
}
