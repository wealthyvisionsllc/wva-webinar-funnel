import { cookies } from "next/headers";
import { connection } from "next/server";
import { getRegistrationRecord, type RegistrationLookup } from "@/lib/db/repo";
import { createSignedCookie, readSignedCookie } from "@/lib/security/crypto";

const COOKIE = "wva_reg";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 14;
const MAX_ORDERS = 10;

// Registering only takes an email address, so a registration never proves who
// owns that email. Paid access is tied to `orders`: checkouts this browser started.
type RegistrationCookie = {
  registrationId?: string;
  /** Issued before registrationId existed. Still honored until it expires. */
  token?: string;
  orders?: string[];
};

async function readCookie() {
  const store = await cookies();
  return readSignedCookie<RegistrationCookie>(store.get(COOKIE)?.value);
}

export async function setRegistrationCookie(registrationId: string, newOrderId?: string) {
  const previous = (await readCookie())?.orders || [];
  const orders = [...new Set(newOrderId ? [...previous, newOrderId] : previous)].slice(-MAX_ORDERS);
  const store = await cookies();
  store.set(COOKIE, createSignedCookie({ registrationId, orders }, MAX_AGE_SECONDS), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function getCurrentRegistration() {
  await connection();
  const cookie = await readCookie();
  let lookup: RegistrationLookup;
  if (cookie?.registrationId) lookup = { id: cookie.registrationId };
  else if (cookie?.token) lookup = { token: cookie.token };
  else return null;
  const record = await getRegistrationRecord(lookup);
  return record ? { ...record, orderIds: cookie.orders || [] } : null;
}
