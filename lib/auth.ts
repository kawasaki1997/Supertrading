import { cookies } from "next/headers";
import { timingSafeEqual } from "crypto";

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const AUTH_COOKIE = "st_auth";

function token() {
  return process.env.AUTH_TOKEN ?? "";
}

/** True if the current request carries a valid admin session cookie. */
export async function isAuthed(): Promise<boolean> {
  const jar = await cookies();
  return !!token() && jar.get(AUTH_COOKIE)?.value === token();
}

/** Verify password and set the session cookie. Returns false if wrong. */
export async function signIn(password: string): Promise<boolean> {
  if (!process.env.ADMIN_PASSWORD || !token() || !safeEqual(password, process.env.ADMIN_PASSWORD)) {
    // Làm chậm việc dò mật khẩu hàng loạt.
    await new Promise((r) => setTimeout(r, 1000));
    return false;
  }
  const jar = await cookies();
  jar.set(AUTH_COOKIE, token(), {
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
