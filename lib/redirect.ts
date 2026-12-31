// Only allow redirects to paths on this site.
export function safeRedirect(value: string | string[] | undefined | null, fallback = "/companions") {
  const v = Array.isArray(value) ? value[0] : value;
  return v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : fallback;
}
