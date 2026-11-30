import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth/config";
import { ROUTE_RULES } from "@/lib/auth/permissions";

const { auth } = NextAuth(authConfig);
export default auth((req) => {
  const path = req.nextUrl.pathname;
  const rule = ROUTE_RULES.find((r) => path.startsWith(r.prefix));
  if (!rule) return;
  const role = req.auth?.user?.role;
  if (!role) {
    const url = new URL("/login", req.url);
    url.searchParams.set("callbackUrl", path);
    return NextResponse.redirect(url);
  }
  if (!rule.roles.includes(role)) return NextResponse.redirect(new URL("/forbidden", req.url));
});
export const config = { matcher: ["/admin/:path*", "/scan/:path*"] };
