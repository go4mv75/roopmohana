import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

/**
 * First line of defence, before any page renders:
 *  - /admin: the session token must be validly signed and carry the admin role.
 *  - /account, /checkout: a session cookie must exist.
 *  - product images: refuse other websites embedding them (hotlinking) and
 *    obvious bulk-download tools.
 * Real authorization still happens on the server (requireUser / requireAdmin),
 * which also re-checks the account against the database.
 */

const IMAGE_PATH = /^\/(products|cutouts|uploads)\/|^\/_next\/image/;
const BULK_TOOLS = /\b(wget|curl|httrack|python-requests|python-urllib|aiohttp|scrapy|go-http-client|libwww|java\/|okhttp|axios|node-fetch|headlesschrome|phantomjs|webcopier|offline explorer|sitesucker|teleport)\b/i;

function allowedHosts(req: NextRequest) {
  // The page's own host, however it was reached (Next normalises 127.0.0.1 to localhost in nextUrl).
  const hosts = new Set([req.nextUrl.host, req.headers.get("host") ?? "", req.headers.get("x-forwarded-host") ?? ""]);
  for (const u of [process.env.SITE_URL, process.env.NEXT_PUBLIC_SITE_URL, "https://roopmohana.com", "https://www.roopmohana.com"]) {
    try {
      if (u) hosts.add(new URL(u).host);
    } catch {}
  }
  return hosts;
}

function secret() {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 32) return new TextEncoder().encode(s);
  if (process.env.NODE_ENV === "production") return null;
  return new TextEncoder().encode("dev-only-insecure-secret-change-me-please-0123456789");
}

async function isAdminToken(token: string | undefined) {
  const key = secret();
  if (!token || !key) return false;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return payload.role === "admin";
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (IMAGE_PATH.test(pathname)) {
    const referer = req.headers.get("referer");
    if (referer) {
      let host = "";
      try {
        host = new URL(referer).host;
      } catch {}
      if (!allowedHosts(req).has(host)) return new NextResponse("Images are for roopmohana.com only.", { status: 403 });
    }
    if (BULK_TOOLS.test(req.headers.get("user-agent") ?? "")) return new NextResponse("Forbidden", { status: 403 });
    return NextResponse.next();
  }

  const token = req.cookies.get("rm_session")?.value;
  const toLogin = () => {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  };

  if (pathname.startsWith("/admin")) {
    if (!token) return toLogin();
    if (!(await isAdminToken(token))) return NextResponse.redirect(new URL("/", req.url));
    return NextResponse.next();
  }

  if (!token) return toLogin();
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*", "/checkout", "/products/:path*", "/cutouts/:path*", "/uploads/:path*", "/_next/image"],
};
