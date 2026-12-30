import { isAuthed } from "@/lib/auth";
import { resolveRange, loadOrders, vnDayKey } from "@/lib/analytics";

export const dynamic = "force-dynamic";

// Xuất lịch sử mua hàng (kèm từng tài khoản đã giao) ra CSV — mỗi tài khoản 1 dòng, để tra bảo hành.
export async function GET(req: Request) {
  if (!(await isAuthed())) return new Response("Unauthorized", { status: 401 });

  const url = new URL(req.url);
  const { key, from, to } = resolveRange(url.searchParams.get("range") ?? undefined);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 200);
  const orders = await loadOrders(from, to, q, 20000);

  const cell = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // chặn công thức khi mở bằng Excel
    return `"${s.replace(/"/g, '""')}"`;
  };
  const time = new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  });

  const rows: unknown[][] = [
    ["Thời gian", "Mã đơn", "Khách", "Email", "Sản phẩm", "SL", "Đơn giá", "Tổng", "Trạng thái", "STT acc", "Tài khoản đã giao", "Nick game"],
  ];
  for (const o of orders) {
    const accounts = (o.deliveredContent ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
    const base = [time.format(o.createdAt), o.code, o.user.name, o.user.email, o.productName, o.qty, o.price, o.total, o.status];
    if (accounts.length === 0) rows.push([...base, "", "", o.gameUsername ?? ""]);
    accounts.forEach((a, i) => rows.push([...base, i + 1, a, o.gameUsername ?? ""]));
  }

  const csv = "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  const name = `lich-su-mua-hang_${key}_${vnDayKey(new Date())}.csv`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
