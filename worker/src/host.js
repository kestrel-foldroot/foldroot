// Where a page visit should go so the site has one public address (https://www.foldroot.com). Returns the new URL, or null to
// serve the request here. Page visits (GET and HEAD) from the old workers.dev address and from the bare domain go to www.
// API and admin paths are never redirected, so clients that still use another address keep working.
export function redirectTarget(hostName, method, path, search) {
  const host = String(hostName || "").toLowerCase().split(":")[0];
  const old = host.endsWith(".workers.dev") || host === "foldroot.com";
  if (!old || !(method === "GET" || method === "HEAD")) return null;
  if (path.startsWith("/api/") || path.startsWith("/admin/")) return null;
  return "https://www.foldroot.com" + path + (search || "");
}
