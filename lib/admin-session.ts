// Giá trị cookie phiên admin = SHA-256(AUTH_TOKEN + ADMIN_PASSWORD).
// Đổi ADMIN_PASSWORD (hoặc AUTH_TOKEN) là mọi phiên đăng nhập cũ tự mất hiệu lực.
// Dùng Web Crypto nên chạy được cả trong proxy lẫn server.
export async function adminSessionToken(): Promise<string> {
  const secret = process.env.AUTH_TOKEN ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!secret || !password) return "";
  const data = new TextEncoder().encode(`st-admin:${secret}:${password}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}
