import { cookies } from "next/headers";
import { timingSafeEqual } from "crypto";
import { adminSessionToken } from "./admin-session";

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const AUTH_COOKIE = "st_auth";

/** True if the current request carries a valid admin session cookie. */
export async function isAuthed(): Promise<boolean> {
  const jar = await cookies();
  const t = await adminSessionToken();
  const v = jar.get(AUTH_COOKIE)?.value ?? "";
  return !!t && safeEqual(v, t);
}

/** Verify password and set the session cookie. Returns false if wrong. */
export async function signIn(password: string): Promise<boolean> {
  const t = await adminSessionToken();
  if (!process.env.ADMIN_PASSWORD || !t || !safeEqual(password, process.env.ADMIN_PASSWORD)) {
    // Làm chậm việc dò mật khẩu hàng loạt.
    await new Promise((r) => setTimeout(r, 1000));
    return false;
  }
  const jar = await cookies();
  jar.set(AUTH_COOKIE, t, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  return true;
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  jar.delete(AUTH_COOKIE);
}
