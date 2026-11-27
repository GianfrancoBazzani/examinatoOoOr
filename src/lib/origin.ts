// The origin of the app, for the URLs that the MCP tools return and for the
// check of the `Origin` header (spec 12.2). No server-only: it reads only the
// request and one string.

// A URL with no scheme, or with a scheme such as mailto: or file:, has the
// origin "null": that counts as a URL that cannot be parsed.
function originOf(url: string | undefined): string | null {
  if (!url || !URL.canParse(url)) return null;
  const origin = new URL(url).origin;
  return origin === "null" ? null : origin;
}

/** The origin of configuredUrl (BETTER_AUTH_URL) if it is set. If not, the origin of request.url. */
export function appOrigin(request: Request, configuredUrl: string | undefined): string {
  return originOf(configuredUrl) ?? new URL(request.url).origin;
}

/**
 * With an Origin header: true only if it is equal to the origin of the app.
 * If configuredUrl is set, that is its origin only: the origin of request.url
 * follows the Host header, thus a DNS rebinding page would pass a check
 * against it. With no configuredUrl, the origin of request.url. With no Origin
 * header: the value of allowMissing.
 */
export function originAllowed(
  request: Request,
  configuredUrl: string | undefined,
  allowMissing: boolean,
): boolean {
  const header = request.headers.get("origin");
  if (header === null) return allowMissing;
  return header === appOrigin(request, configuredUrl);
}
