/**
 * The address a typed website stands for: "example.com" becomes
 * "https://example.com/". Returns null for anything that is not a plain web
 * address, including text with spaces in it.
 */
export function websiteUrl(value) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text || /\s/.test(text)) return null;
  try {
    const url = new URL(text.includes("://") ? text : `https://${text}`);
    const web = url.protocol === "https:" || url.protocol === "http:";
    if (web && url.hostname.includes(".") && !url.username && !url.password) return url.href;
  } catch {
    /* not an address */
  }
  return null;
}
