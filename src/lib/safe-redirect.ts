/**
 * Returns `target` only when it is a same-site path such as "/dashboard";
 * anything else (absolute URLs, protocol-relative "//evil.example",
 * backslash tricks, javascript: URLs) falls back to `fallback`. Used for the
 * post-login `callbackUrl` so it can't redirect users off-site (#199).
 */
export function safeRedirectPath(target: string | null | undefined, fallback = '/dashboard'): string {
  if (!target) return fallback;
  const value = target.trim();
  if (!value.startsWith('/')) return fallback;
  if (value.startsWith('//') || value.startsWith('/\\') || value.includes('\\')) return fallback;
  // Control characters can be stripped by browsers and turn a path into a URL.
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  try {
    const url = new URL(value, 'https://placeholder.invalid');
    if (url.origin !== 'https://placeholder.invalid') return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
