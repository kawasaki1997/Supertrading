"use client";

import { useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  ShoppingBag,
  Users,
  CreditCard,
  Wallet,
  Package,
  Search,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  Download,
  ShieldAlert,
} from "lucide-react";
import { RANGES, type RangeKey } from "@/lib/analytics-ranges";

type Stats = {
  revenue: number;
  orders: number;
  accountsSold: number;
  buyers: number;
  avgOrder: number;
  cancelled: number;
  refunded: number;
  depositAmount: number;
  depositCount: number;
  depositPending: number;
  depositPendingAmount: number;
  depositRejected: number;
  newUsers: number;
  totalUsers: number;
  balance: number;
  stockAccounts: number;
  stockValue: number;
};

type Order = {
  id: string;
  code: string;
  userName: string;
  userEmail: string;
  productName: string;
  price: number;
  qty: number;
  total: number;
  status: string;
  deliveryType: string;
  gameUsername: string | null;
  accounts: string[];
  createdAt: string;
};

type Deposit = {
  id: string;
  code: string;
  userName: string;
  userEmail: string;
  method: string;
  symbol: string;
  amountUsd: number;
  cryptoAmount: number;
  status: string;
  txHash: string | null;
  note: string | null;
  createdAt: string;
  confirmedAt: string | null;
};

const usd = (n: number) => `$${n.toFixed(2)}`;
const fmt = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "medium",
  timeZone: "Asia/Ho_Chi_Minh",
});
const time = (s: string) => fmt.format(new Date(s));

const ORDER_STATUS: Record<string, [string, string]> = {
  COMPLETED: ["Hoàn tất", "bg-emerald-soft/12 text-emerald-soft"],
  DELIVERED: ["Đã giao", "bg-emerald-soft/12 text-emerald-soft"],
  PENDING: ["Chờ giao", "bg-amber-500/15 text-amber-700"],
  CANCELLED: ["Đã hủy", "bg-rose-soft/12 text-rose-soft"],
};
const DEPOSIT_STATUS: Record<string, [string, string]> = {
  COMPLETED: ["Đã cộng", "bg-emerald-soft/12 text-emerald-soft"],
  PENDING: ["Đang chờ", "bg-amber-500/15 text-amber-700"],
  REJECTED: ["Từ chối", "bg-rose-soft/12 text-rose-soft"],
  FAILED: ["Lỗi", "bg-rose-soft/12 text-rose-soft"],
};
const METHOD: Record<string, string> = {
  USDT_BEP20: "USDT BEP-20",
  LTC: "Litecoin",
  BANK: "Ngân hàng",
  MOMO: "MoMo",
};

function Badge({ map, value }: { map: Record<string, [string, string]>; value: string }) {
  const [label, cls] = map[value] ?? [value, "bg-ink-700 text-parchment-dim"];
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{label}</span>;
}

function Card({
  icon: Icon,
  label,
  value,
  sub,
  tone = "text-gold-400",
}: {
  icon: typeof TrendingUp;
  label: string;
  value: string;
  sub?: string;
  tone?: string;
}) {
  return (
    <div className="rounded-xl glass p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted">{label}</p>
          <p className={`mt-1 font-display text-2xl font-bold ${tone}`}>{value}</p>
          {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
        </div>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-ink-700">
          <Icon className={`h-5 w-5 ${tone}`} />
        </span>
      </div>
    </div>
  );
}

function CopyBtn({ text, label }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(text);
        setOk(true);
        setTimeout(() => setOk(false), 1200);
      }}
      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold text-gold-400 hover:bg-ink-700"
      title="Sao chép"
    >
      {ok ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {label}
    </button>
  );
}

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-amber-200 px-0.5 text-parchment">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

function OrderRow({ o, q }: { o: Order; q: string }) {
  const hit = !!q && o.accounts.some((a) => a.toLowerCase().includes(q.toLowerCase()));
  const [open, setOpen] = useState(hit);
  return (
    <>
      <tr className={`border-t border-ink-600/60 align-top ${hit ? "bg-amber-50" : ""}`}>
        <td className="px-3 py-2.5">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-semibold text-gold-600"
          >
            {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            <Highlight text={o.code} q={q} />
          </button>
          <p className="ml-[18px] text-[11px] text-muted">{time(o.createdAt)}</p>
        </td>
        <td className="px-3 py-2.5">
          <p className="text-sm font-medium text-parchment"><Highlight text={o.userName} q={q} /></p>
          <p className="text-[11px] text-muted"><Highlight text={o.userEmail} q={q} /></p>
        </td>
        <td className="px-3 py-2.5">
          <p className="text-sm text-parchment"><Highlight text={o.productName} q={q} /></p>
          <p className="text-[11px] text-muted">
            {o.qty} × {usd(o.price)} · {o.deliveryType === "MANUAL" ? "Giao tay" : "Tự động"}
          </p>
        </td>
        <td className="px-3 py-2.5 text-right text-sm font-bold text-parchment">{usd(o.total)}</td>
        <td className="px-3 py-2.5"><Badge map={ORDER_STATUS} value={o.status} /></td>
        <td className="px-3 py-2.5 text-xs text-parchment-dim">
          {o.accounts.length ? `${o.accounts.length} tài khoản` : o.gameUsername ? `Nick: ${o.gameUsername}` : "—"}
        </td>
      </tr>
      {open && (
        <tr className={hit ? "bg-amber-50" : "bg-ink-800"}>
          <td colSpan={6} className="px-3 pb-3 pt-1">
            {o.accounts.length ? (
              <div className="rounded-lg border border-ink-600 bg-white">
                <div className="flex items-center justify-between border-b border-ink-600 px-3 py-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Tài khoản đã giao cho {o.userEmail}
                  </span>
                  <CopyBtn text={o.accounts.join("\n")} label="Chép tất cả" />
                </div>
                <ol className="max-h-72 divide-y divide-ink-700 overflow-y-auto">
                  {o.accounts.map((a, i) => (
                    <li key={i} className="flex items-start gap-2 px-3 py-1.5">
                      <span className="w-6 shrink-0 pt-0.5 text-right text-[11px] text-muted">{i + 1}</span>
                      <code className="min-w-0 flex-1 break-all font-mono text-[11px] leading-relaxed text-parchment">
                        <Highlight text={a} q={q} />
                      </code>
                      <CopyBtn text={a} />
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <p className="text-xs text-muted">
                Chưa có tài khoản giao{o.gameUsername ? ` · nick game khách: ${o.gameUsername}` : ""}.
              </p>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

export function AnalyticsDashboard({
  range,
  q,
  tab,
  limit,
  stats,
  byProduct,
  byDay,
  orders,
  matchedOrders,
  deposits,
  matchedDeposits,
}: {
  range: RangeKey;
  q: string;
  tab: "orders" | "deposits";
  limit: number;
  stats: Stats;
  byProduct: { name: string; orders: number; qty: number; revenue: number }[];
  byDay: { date: string; revenue: number; orders: number; accounts: number; deposits: number }[];
  orders: Order[];
  matchedOrders: number;
  deposits: Deposit[];
  matchedDeposits: number;
}) {
  const href = (p: Partial<{ range: string; q: string; tab: string }>) => {
    const s = new URLSearchParams({ range, tab, ...(q ? { q } : {}), ...p });
    if (!s.get("q")) s.delete("q");
    return `/admin/analytics?${s}`;
  };
  const maxDay = Math.max(1, ...byDay.map((d) => d.revenue));
  const rangeLabel = RANGES.find((r) => r.key === range)?.label ?? "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-gold-grad">Thống kê & Lịch sử giao dịch</h1>
          <p className="mt-1 text-sm text-muted">Số liệu theo giờ Việt Nam · đang xem: {rangeLabel}</p>
        </div>
        <div className="flex flex-wrap gap-1.5 rounded-xl glass p-1">
          {RANGES.map((r) => (
            <Link
              key={r.key}
              href={href({ range: r.key })}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                r.key === range ? "bg-gold-600 text-white" : "text-parchment-dim hover:bg-ink-700"
              }`}
            >
              {r.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Thẻ số liệu */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          icon={TrendingUp}
          label="Doanh thu bán hàng"
          value={usd(stats.revenue)}
          sub={`TB ${usd(stats.avgOrder)}/đơn${stats.cancelled ? ` · ${stats.cancelled} đơn hủy (−${usd(stats.refunded)})` : ""}`}
        />
        <Card
          icon={ShoppingBag}
          label="Đơn hàng · tài khoản đã bán"
          value={`${stats.orders} · ${stats.accountsSold}`}
          sub={`${stats.buyers} khách mua`}
        />
        <Card
          icon={CreditCard}
          label="Tiền nạp đã cộng"
          value={usd(stats.depositAmount)}
          sub={`${stats.depositCount} lệnh · ${stats.depositPending} chờ (${usd(stats.depositPendingAmount)}) · ${stats.depositRejected} từ chối/lỗi`}
          tone="text-emerald-soft"
        />
        <Card
          icon={Users}
          label="Khách đăng ký mới"
          value={`${stats.newUsers}`}
          sub={`Tổng ${stats.totalUsers} tài khoản`}
          tone="text-royal-400"
        />
        <Card
          icon={Wallet}
          label="Số dư khách đang giữ (hiện tại)"
          value={usd(stats.balance)}
          sub="Tiền khách đã nạp nhưng chưa tiêu"
          tone="text-royal-400"
        />
        <Card
          icon={Package}
          label="Kho còn lại (hiện tại)"
          value={`${stats.stockAccounts} acc`}
          sub={`Giá trị nếu bán hết ${usd(stats.stockValue)}`}
          tone="text-parchment"
        />
      </div>

      {/* Theo ngày + theo sản phẩm */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl glass p-4">
          <h2 className="mb-3 text-sm font-bold text-parchment">Theo ngày</h2>
          {byDay.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">Chưa có giao dịch trong khoảng này.</p>
          ) : (
            <div className="space-y-2">
              {byDay.slice(0, 31).map((d) => (
                <div key={d.date} className="grid grid-cols-[84px_1fr_auto] items-center gap-3 text-xs">
                  <span className="font-mono text-parchment-dim">{d.date.split("-").reverse().join("/")}</span>
                  <div className="h-2.5 overflow-hidden rounded-full bg-ink-700">
                    <div className="h-full rounded-full bg-gold-500" style={{ width: `${(d.revenue / maxDay) * 100}%` }} />
                  </div>
                  <span className="text-right text-parchment">
                    <b>{usd(d.revenue)}</b>
                    <span className="text-muted"> · {d.orders} đơn · {d.accounts} acc · nạp {usd(d.deposits)}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl glass p-4">
          <h2 className="mb-3 text-sm font-bold text-parchment">Sản phẩm bán chạy</h2>
          {byProduct.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">Chưa bán sản phẩm nào trong khoảng này.</p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-muted">
                  <th className="pb-2 font-semibold">Sản phẩm</th>
                  <th className="pb-2 text-right font-semibold">Đơn</th>
                  <th className="pb-2 text-right font-semibold">Acc</th>
                  <th className="pb-2 text-right font-semibold">Doanh thu</th>
                </tr>
              </thead>
              <tbody>
                {byProduct.map((p) => (
                  <tr key={p.name} className="border-t border-ink-600/60">
                    <td className="py-1.5 text-parchment">{p.name}</td>
                    <td className="py-1.5 text-right text-parchment-dim">{p.orders}</td>
                    <td className="py-1.5 text-right text-parchment-dim">{p.qty}</td>
                    <td className="py-1.5 text-right font-bold text-parchment">{usd(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Lịch sử */}
      <div className="rounded-xl glass">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-600 p-3">
          <div className="flex gap-1">
            <Link
              href={href({ tab: "orders" })}
              className={`rounded-lg px-3 py-2 text-sm font-bold ${tab === "orders" ? "bg-gold-600 text-white" : "text-parchment-dim hover:bg-ink-700"}`}
            >
              Lịch sử mua hàng ({matchedOrders})
            </Link>
            <Link
              href={href({ tab: "deposits" })}
              className={`rounded-lg px-3 py-2 text-sm font-bold ${tab === "deposits" ? "bg-gold-600 text-white" : "text-parchment-dim hover:bg-ink-700"}`}
            >
              Lịch sử nạp tiền ({matchedDeposits})
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <form action="/admin/analytics" className="relative">
              <input type="hidden" name="range" value={range} />
              <input type="hidden" name="tab" value={tab} />
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                name="q"
                defaultValue={q}
                placeholder={tab === "orders" ? "Mã đơn, email, sản phẩm, username acc…" : "Mã lệnh, email, tx hash…"}
                className="h-9 w-72 rounded-lg border border-ink-600 bg-white pl-9 pr-3 text-sm text-parchment outline-none focus:border-gold-500"
              />
            </form>
            {tab === "orders" && (
              <a
                href={`/api/admin/export-orders?${new URLSearchParams({ range, ...(q ? { q } : {}) })}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink-600 bg-white px-3 text-xs font-bold text-parchment-dim hover:text-gold-600"
              >
                <Download className="h-4 w-4" /> Xuất CSV
              </a>
            )}
          </div>
        </div>

        {tab === "orders" && (
          <p className="flex items-center gap-2 border-b border-ink-600 bg-ink-800 px-4 py-2 text-xs text-parchment-dim">
            <ShieldAlert className="h-4 w-4 shrink-0 text-gold-500" />
            Bảo hành: dán username/mật khẩu của acc lỗi vào ô tìm kiếm (chọn “Tất cả”) để biết khách nào đã mua acc đó.
          </p>
        )}

        <div className="overflow-x-auto">
          {tab === "orders" ? (
            orders.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">Không có đơn nào{q ? ` khớp “${q}”` : ""}.</p>
            ) : (
              <table className="w-full min-w-[820px]">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-muted">
                    <th className="px-3 py-2 font-semibold">Mã đơn · thời gian</th>
                    <th className="px-3 py-2 font-semibold">Khách hàng</th>
                    <th className="px-3 py-2 font-semibold">Sản phẩm</th>
                    <th className="px-3 py-2 text-right font-semibold">Tổng</th>
                    <th className="px-3 py-2 font-semibold">Trạng thái</th>
                    <th className="px-3 py-2 font-semibold">Đã giao</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <OrderRow key={o.id} o={o} q={q} />
                  ))}
                </tbody>
              </table>
            )
          ) : deposits.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">Không có lệnh nạp nào{q ? ` khớp “${q}”` : ""}.</p>
          ) : (
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-muted">
                  <th className="px-3 py-2 font-semibold">Mã lệnh · thời gian</th>
                  <th className="px-3 py-2 font-semibold">Khách hàng</th>
                  <th className="px-3 py-2 font-semibold">Phương thức</th>
                  <th className="px-3 py-2 text-right font-semibold">Số tiền</th>
                  <th className="px-3 py-2 font-semibold">Trạng thái</th>
                  <th className="px-3 py-2 font-semibold">Xác nhận / TX</th>
                </tr>
              </thead>
              <tbody>
                {deposits.map((d) => (
                  <tr key={d.id} className="border-t border-ink-600/60 align-top">
                    <td className="px-3 py-2.5">
                      <p className="font-mono text-xs font-semibold text-gold-600">{d.code}</p>
                      <p className="text-[11px] text-muted">{time(d.createdAt)}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-parchment">{d.userName}</p>
                      <p className="text-[11px] text-muted">{d.userEmail}</p>
                    </td>
                    <td className="px-3 py-2.5 text-parchment-dim">{METHOD[d.method] ?? d.method}</td>
                    <td className="px-3 py-2.5 text-right">
                      <p className="font-bold text-parchment">{usd(d.amountUsd)}</p>
                      {d.symbol !== "USD" && d.symbol !== "VND" && (
                        <p className="text-[11px] text-muted">{d.cryptoAmount} {d.symbol}</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5"><Badge map={DEPOSIT_STATUS} value={d.status} /></td>
                    <td className="px-3 py-2.5 text-[11px] text-muted">
                      {d.confirmedAt ? time(d.confirmedAt) : "—"}
                      {d.txHash && (
                        <span className="mt-0.5 flex items-center gap-1 font-mono">
                          {d.txHash.slice(0, 10)}…{d.txHash.slice(-6)} <CopyBtn text={d.txHash} />
                        </span>
                      )}
                      {d.note && <p className="mt-0.5">{d.note}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {(tab === "orders" ? matchedOrders : matchedDeposits) > limit && (
          <p className="border-t border-ink-600 px-4 py-2 text-xs text-muted">
            Đang hiện {limit} dòng mới nhất. Thu hẹp khoảng ngày, tìm kiếm, hoặc xuất CSV để xem đủ.
          </p>
        )}
      </div>
    </div>
  );
}
