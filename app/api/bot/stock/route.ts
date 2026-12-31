import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { prisma, withRetry } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Danh sách hàng cho bot Discord (CHỈ ĐỌC). Không bao giờ trả StockItem.content.
 * Bảo vệ bằng BOT_API_KEY qua header "Authorization: Bearer <BOT_API_KEY>".
 * Nếu KHÔNG đặt BOT_API_KEY → route bị khóa.
 */
function authorized(req: Request, key: string): boolean {
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${key}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function GET(req: Request) {
  const key = process.env.BOT_API_KEY;
  if (!key) {
    return NextResponse.json({ ok: false, error: "BOT_API_KEY chưa cấu hình" }, { status: 503 });
  }
  if (!authorized(req, key)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  try {
    const [categories, counts] = await withRetry(() =>
      Promise.all([
        prisma.category.findMany({
          orderBy: { order: "asc" },
          select: {
            slug: true,
            title: true,
            products: {
              where: { active: true, price: { gt: 0 } },
              orderBy: { order: "asc" },
              select: { id: true, name: true, price: true, stock: true, deliveryType: true },
            },
          },
        }),
        prisma.stockItem.groupBy({
          by: ["productId"],
          where: { status: "AVAILABLE" },
          _count: { _all: true },
        }),
      ]),
    );

    // Hàng AUTO chỉ bán được khi có đủ StockItem, nên lấy số nhỏ hơn (giống lúc đặt mua).
    const available = new Map(counts.map((c) => [c.productId, c._count._all]));
    return NextResponse.json({
      ok: true,
      categories: categories.map((c) => ({
        slug: c.slug,
        title: c.title,
        products: c.products.map((p) => ({
          id: p.id,
          name: p.name,
          price: p.price,
          stock: Math.max(
            0,
            p.deliveryType === "MANUAL" ? p.stock : Math.min(p.stock, available.get(p.id) ?? 0),
          ),
        })),
      })),
    });
  } catch (e) {
    console.error("[bot/stock] lỗi:", e);
    return NextResponse.json({ ok: false, error: "internal error" }, { status: 500 });
  }
}
