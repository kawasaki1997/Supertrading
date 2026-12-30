import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { settleDepositOrder } from "@/lib/deposit-settle";

export const dynamic = "force-dynamic";

/**
 * Quét & cộng tiền cho các lệnh nạp crypto PENDING (gọi thủ công / monitoring ngoài).
 * Bảo vệ bằng CRON_SECRET giống /api/cron/settle-deposits — trước đây ai cũng gọi được,
 * có thể bị spam để làm nghẽn RPC / vượt giới hạn API blockchain.
 */
async function handle(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ ok: false, error: "CRON_SECRET chưa cấu hình" }, { status: 503 });
  }
  const auth = req.headers.get("authorization") ?? "";
  const keyParam = new URL(req.url).searchParams.get("key") ?? "";
  if (auth !== `Bearer ${secret}` && keyParam !== secret) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const pending = await prisma.depositOrder.findMany({
      where: { status: "PENDING", method: { in: ["USDT_BEP20", "LTC"] }, createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const results = [];
    for (const order of pending) {
      const result = await settleDepositOrder(order);
      results.push({ code: order.code, ...result });
    }

    return NextResponse.json({ ok: true, checked: pending.length, results });
  } catch (e) {
    console.error("[settle-deposits] lỗi:", e);
    return NextResponse.json({ ok: false, error: "internal error" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  return handle(req);
}

export async function POST(req: Request) {
  return handle(req);
}
