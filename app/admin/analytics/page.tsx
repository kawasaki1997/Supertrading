import { prisma } from "@/lib/db";
import { AnalyticsDashboard } from "@/components/admin/AnalyticsDashboard";
import { resolveRange, orderWhere, depositWhere, loadOrders, vnDayKey } from "@/lib/analytics";

export const dynamic = "force-dynamic";
export const metadata = { title: "Thống kê — Admin" };

const TABLE_LIMIT = 300;

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; q?: string; tab?: string }>;
}) {
  const sp = await searchParams;
  const { key: range, from, to } = resolveRange(sp.range);
  const q = (sp.q ?? "").trim().slice(0, 200);
  const tab = sp.tab === "deposits" ? "deposits" : "orders";

  // Số liệu thống kê theo khoảng ngày (không phụ thuộc ô tìm kiếm).
  const inRange = orderWhere(from, to);
  const sold = { ...inRange, status: { not: "CANCELLED" } };
  const depRange = depositWhere(from, to);
  const createdAt = from || to ? { ...(from ? { gte: from } : {}), ...(to ? { lt: to } : {}) } : undefined;

  const [
    orderAgg,
    cancelledAgg,
    buyers,
    byProduct,
    depByStatus,
    newUsers,
    totalUsers,
    balance,
    stockLeft,
    dayOrders,
    dayDeposits,
    orders,
    deposits,
    matchedOrders,
    matchedDeposits,
  ] = await Promise.all([
    prisma.order.aggregate({ where: sold, _sum: { total: true, qty: true }, _count: true }),
    prisma.order.aggregate({ where: { ...inRange, status: "CANCELLED" }, _sum: { total: true }, _count: true }),
    prisma.order.groupBy({ by: ["userId"], where: sold }),
    prisma.order.groupBy({
      by: ["productName"],
      where: sold,
      _sum: { total: true, qty: true },
      _count: true,
      orderBy: { _sum: { total: "desc" } },
      take: 15,
    }),
    prisma.depositOrder.groupBy({ by: ["status"], where: depRange, _sum: { amountUsd: true }, _count: true }),
    prisma.user.count({ where: createdAt ? { createdAt } : {} }),
    prisma.user.count(),
    prisma.user.aggregate({ _sum: { balance: true } }),
    prisma.product.findMany({
      where: { active: true, stock: { gt: 0 } },
      select: { stock: true, price: true },
    }),
    prisma.order.findMany({ where: sold, select: { createdAt: true, total: true, qty: true } }),
    prisma.depositOrder.findMany({
      where: { ...depRange, status: "COMPLETED" },
      select: { createdAt: true, amountUsd: true },
    }),
    loadOrders(from, to, q, TABLE_LIMIT),
    prisma.depositOrder.findMany({
      where: depositWhere(from, to, q),
      orderBy: { createdAt: "desc" },
      take: TABLE_LIMIT,
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.order.count({ where: orderWhere(from, to, q) }),
    prisma.depositOrder.count({ where: depositWhere(from, to, q) }),
  ]);

  const dep = (s: string) => depByStatus.find((d) => d.status === s);
  const revenue = orderAgg._sum.total ?? 0;

  // Doanh thu & nạp theo ngày (giờ VN)
  const days = new Map<string, { revenue: number; orders: number; accounts: number; deposits: number }>();
  const day = (k: string) => {
    if (!days.has(k)) days.set(k, { revenue: 0, orders: 0, accounts: 0, deposits: 0 });
    return days.get(k)!;
  };
  for (const o of dayOrders) {
    const d = day(vnDayKey(o.createdAt));
    d.revenue += o.total;
    d.orders += 1;
    d.accounts += o.qty;
  }
  for (const d of dayDeposits) day(vnDayKey(d.createdAt)).deposits += d.amountUsd;

  return (
    <AnalyticsDashboard
      range={range}
      q={q}
      tab={tab}
      limit={TABLE_LIMIT}
      stats={{
        revenue,
        orders: orderAgg._count,
        accountsSold: orderAgg._sum.qty ?? 0,
        buyers: buyers.length,
        avgOrder: orderAgg._count ? revenue / orderAgg._count : 0,
        cancelled: cancelledAgg._count,
        refunded: cancelledAgg._sum.total ?? 0,
        depositAmount: dep("COMPLETED")?._sum.amountUsd ?? 0,
        depositCount: dep("COMPLETED")?._count ?? 0,
        depositPending: dep("PENDING")?._count ?? 0,
        depositPendingAmount: dep("PENDING")?._sum.amountUsd ?? 0,
        depositRejected: (dep("REJECTED")?._count ?? 0) + (dep("FAILED")?._count ?? 0),
        newUsers,
        totalUsers,
        balance: balance._sum.balance ?? 0,
        stockAccounts: stockLeft.reduce((s, p) => s + p.stock, 0),
        stockValue: stockLeft.reduce((s, p) => s + (p.price > 0 ? p.price * p.stock : 0), 0),
      }}
      byProduct={byProduct.map((p) => ({
        name: p.productName,
        orders: p._count,
        qty: p._sum.qty ?? 0,
        revenue: p._sum.total ?? 0,
      }))}
      byDay={[...days.entries()]
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([date, v]) => ({ date, ...v }))}
      orders={orders.map((o) => ({
        id: o.id,
        code: o.code,
        userName: o.user.name,
        userEmail: o.user.email,
        productName: o.productName,
        price: o.price,
        qty: o.qty,
        total: o.total,
        status: o.status,
        deliveryType: o.deliveryType,
        gameUsername: o.gameUsername,
        accounts: (o.deliveredContent ?? "").split("\n").map((s) => s.trim()).filter(Boolean),
        createdAt: o.createdAt.toISOString(),
      }))}
      matchedOrders={matchedOrders}
      deposits={deposits.map((d) => ({
        id: d.id,
        code: d.code,
        userName: d.user.name,
        userEmail: d.user.email,
        method: d.method,
        symbol: d.symbol,
        amountUsd: d.amountUsd,
        cryptoAmount: d.cryptoAmount,
        status: d.status,
        txHash: d.txHash,
        note: d.note,
        createdAt: d.createdAt.toISOString(),
        confirmedAt: d.confirmedAt?.toISOString() ?? null,
      }))}
      matchedDeposits={matchedDeposits}
    />
  );
}
