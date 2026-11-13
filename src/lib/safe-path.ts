/**
 * Only same-site relative paths may be used as post-login destinations.
 * Rejects "//evil.com", "/\evil.com" (browsers treat \ as /), schemes and control characters.
 */
export function safePath(next: unknown, fallback = "/account"): string {
  const n = typeof next === "string" ? next : "";
  return /^\/(?![/\\])[^\\\s\u0000-\u001f\u007f]*$/.test(n) && n.length <= 512 ? n : fallback;
}
