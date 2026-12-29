import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { readSignedCookie } from "@/lib/security/crypto";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const session = readSignedCookie<{ role?: string }>(request.cookies.get("wva_admin")?.value);
    if (session?.role !== "admin") {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
