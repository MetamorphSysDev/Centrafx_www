const ALLOWED_PROTOCOLS = new Set(['https:', 'http:']);

/** Returns the URL string when it is an absolute http(s) link, otherwise null (blocks javascript:, data:, etc.). */
export function safeExternalUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const url = new URL(raw.trim());
    return ALLOWED_PROTOCOLS.has(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
