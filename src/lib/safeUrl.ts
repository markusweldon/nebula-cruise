// Only http(s) image URLs, and nothing that could break out of url("…")
export function safeImageUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw, location.href);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (/["')\\]/.test(u.href)) return null;
  return u.href;
}
