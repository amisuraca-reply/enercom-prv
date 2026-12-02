// Reads JWT claims WITHOUT verifying the signature (HMAC key is held by the IAM only).
// Use only to return the caller's own data back to them, never for authorization.

export type JwtPayload = Record<string, unknown>;

export function decodeJwtPayload(token: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const payload: unknown = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return payload && typeof payload === 'object' ? (payload as JwtPayload) : null;
  } catch {
    return null;
  }
}

export function isJwtExpired(payload: JwtPayload, nowMs = Date.now()): boolean {
  return typeof payload.exp !== 'number' || payload.exp * 1000 <= nowMs;
}

// Claim keys may be serialized in any casing
export function getClaim(payload: JwtPayload, name: string): unknown {
  const key = Object.keys(payload).find((candidate) => candidate.toLowerCase() === name.toLowerCase());
  return key === undefined ? undefined : payload[key];
}
