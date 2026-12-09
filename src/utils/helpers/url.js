const EXTERNAL_PROTOCOLS = new Set(['https:', 'http:']);

/** Returns the URL string when it is an absolute http(s) link, otherwise null (blocks javascript:, data:, etc.). */
export function safeExternalUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const url = new URL(raw.trim());
    return EXTERNAL_PROTOCOLS.has(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Safe URL for same-origin assets (upload banners, notification images).
 * Allows absolute http(s) and root-relative paths; rejects schemes and protocol-relative hosts.
 */
export function safeAssetUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const value = raw.trim();
  if (value.startsWith('/') && !value.startsWith('//')) {
    try {
      const url = new URL(value, typeof window !== 'undefined' ? window.location.origin : 'https://local.invalid');
      return `${url.pathname}${url.search}`;
    } catch {
      return null;
    }
  }
  try {
    const url = new URL(value);
    if (!EXTERNAL_PROTOCOLS.has(url.protocol)) return null;
    if (url.protocol === 'http:' && typeof window !== 'undefined' && window.location.protocol === 'https:') {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}
