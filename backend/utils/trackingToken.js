import crypto from "crypto";

/**
 * Generates a citizen-facing tracking token AND the hash that we persist.
 * The raw token is returned to the caller exactly once (in the API
 * response body) and is never written to the database or logs.
 */
export function generateTrackingToken() {
  const raw = crypto.randomBytes(24).toString("base64url"); // 32 chars, URL-safe
  const formatted = `CI-${raw}`;
  return { rawToken: formatted, tokenHash: hashTrackingToken(formatted) };
}

export function hashTrackingToken(rawToken) {
  const salt = process.env.TOKEN_SALT || "";
  if (!salt) {
    throw new Error("TOKEN_SALT is not configured");
  }
  return crypto.createHash("sha256").update(`${salt}:${rawToken}`).digest("hex");
}
