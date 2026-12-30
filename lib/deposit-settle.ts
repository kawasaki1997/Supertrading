import { revalidatePath } from "next/cache";
import { prisma, withRetry } from "@/lib/db";
import { createNotification } from "@/lib/notify";
import { fetchIncoming } from "@/lib/chain";

// LƯU Ý: file này KHÔNG có "use server" — các hàm ở đây chỉ gọi được từ server
// (route cron, server action đã kiểm tra quyền), trình duyệt không gọi trực tiếp được.

/* ----------------- tự động khớp & cộng tiền on-chain ----------------- */

export type CheckResult = { status: string; credited?: number };

type PendingOrder = {
  id: string;
  code: string;
  userId: string;
  method: string;
  symbol: string;
  amountUsd: number;
  cryptoAmount: number;
  address: string;
  status: string;
  createdAt: Date;
};

// Cache blockchain txs để tránh rate limit (TTL 90s)
const txCache = new Map<string, { txs: any[]; expires: number }>();

/**
 * Lõi khớp & cộng tiền cho 1 lệnh nạp PENDING (KHÔNG phụ thuộc session).
 * Dùng chung cho: client tự dò (checkDepositAction) và cron server (settle-deposits route).
 */
export async function settleDepositOrder(input: Pick<PendingOrder, "id">): Promise<CheckResult> {
  // Luôn đọc lại lệnh từ DB — không bao giờ tin số tiền/userId/địa chỉ do nơi gọi truyền vào.
  const order = await prisma.depositOrder.findUnique({ where: { id: input.id } });
  if (!order) return { status: "PENDING" };
  if (order.status !== "PENDING") return { status: order.status };
  // Chỉ lệnh crypto mới dò blockchain. BANK/MOMO có address rỗng → nếu dò sẽ quét nhầm
  // giao dịch tới địa chỉ 0x000… và có thể cộng tiền sai. Hai loại này do webhook xử lý.
  if (order.method !== "USDT_BEP20" && order.method !== "LTC") return { status: "PENDING" };
  if (!order.address || /CHUA_CAU_HINH/.test(order.address)) return { status: "PENDING" };

  // Cache theo method+address để tránh gọi API blockchain nhiều lần
  const cacheKey = `${order.method}:${order.address}`;
  const cached = txCache.get(cacheKey);
  let txs;

  if (cached && cached.expires > Date.now()) {
    txs = cached.txs;
  } else {
    try {
      txs = await fetchIncoming(order.method, order.address, order.createdAt.getTime());
      txCache.set(cacheKey, { txs, expires: Date.now() + 90_000 });
    } catch (e) {
      console.error(`[settle ${order.code}] đọc blockchain lỗi:`, e);
      return { status: "PENDING" };
    }
  }

  // Khớp theo ĐÚNG số crypto độc nhất đã sinh cho lệnh (phần lẻ riêng), không theo USD ±$0.50.
  // Khớp theo USD trước đây cho phép: trả thiếu tới $0.50, và một lệnh "cướp" giao dịch của
  // khách khác có số tiền gần bằng trên ví dùng chung.
  const step = order.symbol === "USDT" ? 0.0001 : 0.000001;
  const cryptoTolerance = step / 2;
  const sinceTs = Math.floor(order.createdAt.getTime() / 1000) - 600; // đệm 10 phút

  console.log(`[settle ${order.code}] method=${order.method} want=${order.cryptoAmount} ${order.symbol} txCount=${txs.length}`);

  for (const tx of txs) {
    if (Math.abs(tx.amount - order.cryptoAmount) > cryptoTolerance) continue;
    if (tx.ts && tx.ts < sinceTs) continue;

    // tx này đã dùng cho lệnh khác chưa?
    const used = await prisma.depositOrder.findUnique({ where: { txHash: tx.hash } });
    if (used) continue;

    try {
      // Điều kiện PENDING → cron và trình duyệt cùng dò một lúc cũng chỉ cộng 1 lần.
      const credited = await withRetry(() =>
        prisma.$transaction(async (txn) => {
          const res = await txn.depositOrder.updateMany({
            where: { id: order.id, status: "PENDING" },
            data: { status: "COMPLETED", confirmedAt: new Date(), txHash: tx.hash },
          });
          if (res.count === 0) return false;
          await txn.user.update({
            where: { id: order.userId },
            data: { balance: { increment: order.amountUsd } },
          });
          return true;
        }),
      );
      if (!credited) {
        const fresh = await prisma.depositOrder.findUnique({ where: { id: order.id } });
        return { status: fresh?.status ?? "PENDING" };
      }
    } catch (e) {
      console.error(`[settle ${order.code}] cộng tiền lỗi:`, e);
      const fresh = await prisma.depositOrder.findUnique({ where: { id: order.id } });
      return { status: fresh?.status ?? "PENDING" };
    }

    await createNotification({
      userId: order.userId,
      type: "DEPOSIT",
      amount: order.amountUsd,
      href: `/nap-tien/${order.code}`,
    });
    revalidatePath("/nap-tien");
    revalidatePath("/admin/deposits");
    return { status: "COMPLETED", credited: order.amountUsd };
  }

  return { status: "PENDING" };
}

