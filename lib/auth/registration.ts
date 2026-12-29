import { cookies } from "next/headers";
import { connection } from "next/server";
import { createSignedCookie, readSignedCookie } from "@/lib/security/crypto";

const COOKIE = "wva_reg";

export async function setRegistrationCookie(token: string) {
  const store = await cookies();
  store.set(COOKIE, createSignedCookie({ token }, 60 * 60 * 24 * 14), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function getRegistrationToken() {
  await connection();
  const store = await cookies();
  const session = readSignedCookie<{ token?: string }>(store.get(COOKIE)?.value);
  return session?.token || null;
}
