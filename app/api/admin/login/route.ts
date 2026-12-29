import { NextResponse } from "next/server";
import { adminCookieName, adminCookieValue, verifyAdminPassword } from "@/lib/auth/admin";
import { hitRateLimit } from "@/lib/db/repo";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const allowed = await hitRateLimit(`admin:${ip}`, 8, 15 * 60_000);
  if (!allowed) return NextResponse.json({ error: "Too many attempts." }, { status: 429 });
  const { password } = (await request.json()) as { password?: string };
  if (!password || !verifyAdminPassword(password)) {
    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(adminCookieName, adminCookieValue(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}
