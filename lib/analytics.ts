import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import type { RangeKey } from "@/lib/analytics-ranges";
export { RANGES, type RangeKey } from "@/lib/analytics-ranges";

// Mốc thời gian tính theo giờ Việt Nam (UTC+7), server Vercel chạy UTC.
const VN_OFFSET = 7 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

export function startOfVnDay(t = Date.now()) {
  return new Date(Math.floor((t + VN_OFFSET) / DAY) * DAY - VN_OFFSET);
}

export function resolveRange(key: string | undefined): { key: RangeKey; from?: Date; to?: Date } {
  const today = startOfVnDay();
  switch (key) {
    case "yesterday":
      return { key, from: new Date(today.getTime() - DAY), to: today };
    case "7d":
      return { key, from: new Date(today.getTime() - 6 * DAY) };
    case "30d":
      return { key, from: new Date(today.getTime() - 29 * DAY) };
    case "all":
      return { key };
    default:
      return { key: "today", from: today };
  }
}

/** Ngày (giờ VN) dạng YYYY-MM-DD, để gom doanh thu theo ngày. */
export function vnDayKey(d: Date) {
  return new Date(d.getTime() + VN_OFFSET).toISOString().slice(0, 10);
}

function dateWhere(from?: Date, to?: Date) {
  if (!from && !to) return undefined;
  return { ...(from ? { gte: from } : {}), ...(to ? { lt: to } : {}) };
}

/** Lọc đơn: theo thời gian + từ khóa (mã đơn, sản phẩm, khách, hoặc nội dung tài khoản đã giao). */
export function orderWhere(from?: Date, to?: Date, q?: string): Prisma.OrderWhereInput {
  const term = q?.trim();
  return {
    ...(dateWhere(from, to) ? { createdAt: dateWhere(from, to) } : {}),
    ...(term
      ? {
          OR: [
            { code: { contains: term, mode: "insensitive" } },
            { productName: { contains: term, mode: "insensitive" } },
            { deliveredContent: { contains: term, mode: "insensitive" } },
            { gameUsername: { contains: term, mode: "insensitive" } },
            { user: { email: { contains: term, mode: "insensitive" } } },
            { user: { name: { contains: term, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
}

export function depositWhere(from?: Date, to?: Date, q?: string): Prisma.DepositOrderWhereInput {
  const term = q?.trim();
  return {
    ...(dateWhere(from, to) ? { createdAt: dateWhere(from, to) } : {}),
    ...(term
      ? {
          OR: [
            { code: { contains: term, mode: "insensitive" } },
            { txHash: { contains: term, mode: "insensitive" } },
            { user: { email: { contains: term, mode: "insensitive" } } },
            { user: { name: { contains: term, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
}

export async function loadOrders(from?: Date, to?: Date, q?: string, take = 300) {
  return prisma.order.findMany({
    where: orderWhere(from, to, q),
    orderBy: { createdAt: "desc" },
    take,
    include: { user: { select: { name: true, email: true } } },
  });
}
