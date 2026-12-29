import { cookies } from "next/headers";
import { connection } from "next/server";
import { createSignedCookie, readSignedCookie, safeEqual } from "@/lib/security/crypto";

const COOKIE = "wva_admin";

export async function isAdminAuthenticated() {
  await connection();
  const store = await cookies();
  const session = readSignedCookie<{ role?: string }>(store.get(COOKIE)?.value);
  return session?.role === "admin";
}

export async function requireAdmin() {
  if (!(await isAdminAuthenticated())) {
    throw new Error("UNAUTHORIZED");
  }
}

export function verifyAdminPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  return safeEqual(password, expected);
}

export function adminCookieValue() {
  return createSignedCookie({ role: "admin" }, 60 * 60 * 12);
}

export const adminCookieName = COOKIE;
