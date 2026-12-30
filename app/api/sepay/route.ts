import { NextRequest, NextResponse } from "next/server";
import { prisma, withRetry } from "@/lib/db";
import { createNotification } from "@/lib/notify";
import { revalidatePath } from "next/cache";
import { timingSafeEqual } from "crypto";

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Header Authorization phải là "Apikey <key>" (hoặc "Bearer <key>"), với key khớp
 * SEPAY_SECRET hoặc SEPAY_API_KEY (Vercel đang có cả hai biến).
 */
function verifySepayAuth(req: NextRequest): boolean {
  const keys = [process.env.SEPAY_SECRET, process.env.SEPAY_API_KEY]
    .map((k) => (k ?? "").trim())
    .filter(Boolean);
  if (keys.length === 0) {
    console.error("[SePay] Chưa cấu hình SEPAY_SECRET / SEPAY_API_KEY — từ chối mọi webhook.");
    return false;
  }
  const auth = (req.headers.get("authorization") ?? "").trim();
  const m = auth.match(/^(?:apikey|bearer)\s+(.+)$/i);
  if (!m) {
    console.warn("[SePay] Webhook thiếu header Authorization: Apikey …");
    return false;
  }
  const given = m[1].trim();
  const ok = keys.some((k) => safeEqual(given, k));
  if (!ok) console.warn("[SePay] Sai API Key — kiểm tra khóa trong SePay khớp SEPAY_SECRET trên Vercel.");
  return ok;
}

/**
 * Webhook SePay — nhận thông báo chuyển khoản ngân hàng VN,
 * khớp theo nội dung chuyển khoản (mã lệnh), cộng tiền tự động.
 *
 * SePay POST tới endpoint này khi có giao dịch mới:
 * {
 *   "id": "123456",
 *   "gateway": "MB",
 *   "transactionDate": "2026-07-22 10:30:00",
 *   "accountNumber": "0373434066",
 *   "subAccount": null,
 *   "transferType": "in",
 *   "transferAmount": 125000,
 *   "accumulated": 500000,
 *   "code": "NAP1234ABCD",  ← nội dung CK
 *   "content": "NAP1234ABCD",
 *   "description": "NGUYEN VAN A chuyen tien",
 *   "referenceCode": "FT26202123456"
 * }
 */
export async function POST(req: NextRequest) {
  // BẮT BUỘC xác thực: nếu không, ai cũng có thể tự POST giả "đã chuyển khoản"
  // cho lệnh nạp của mình và được cộng tiền mà không trả đồng nào.
  // SePay → Webhooks → Kiểu chứng thực "API Key" sẽ gửi header:
  //   Authorization: Apikey <SEPAY_API_KEY>
  if (!verifySepayAuth(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  // LOG toàn bộ payload để debug
  console.log("[SePay] Webhook received:", JSON.stringify(body, null, 2));

  const {
    transferType,
    transferAmount,
    code,
    content,
    description,
    referenceCode,
  } = body;

  // Chỉ xử lý giao dịch NHẬN TIỀN (in)
  if (transferType !== "in") {
    return NextResponse.json({ ok: true, message: "ignored: not incoming" });
  }

  // Nội dung CK phải có mã lệnh NAP...
  // Extract mã NAP từ nội dung (có thể có prefix SEVQR, suffix FT...)
  // Thử nhiều field: code, content, description
  const rawContent = (code || content || description || "").toString().trim().toUpperCase();
  console.log("[SePay] Parsing content:", rawContent);

  const match = rawContent.match(/NAP[A-F0-9]{8}/);
  if (!match) {
    console.warn("[SePay] No valid NAP code found in:", rawContent);
    return NextResponse.json({ ok: true, message: "ignored: no valid NAP code found" });
  }
  const orderCode = match[0];
  console.log("[SePay] Extracted order code:", orderCode);

  // Tìm lệnh nạp PENDING
  const order = await prisma.depositOrder.findUnique({
    where: { code: orderCode },
  });

  if (!order) {
    return NextResponse.json({ ok: true, message: "order not found" });
  }

  if (order.method !== "BANK") {
    return NextResponse.json({ ok: true, message: "order is not BANK method" });
  }

  if (order.status !== "PENDING") {
    return NextResponse.json({ ok: true, message: "order already processed" });
  }

  // Kiểm tra số tiền (VND) — lệch ±500 VND chấp nhận
  const expectedVnd = Math.round(order.amountUsd / 0.00004); // 1 USD = 25,000 VND
  const receivedVnd = Number(transferAmount);

  if (Math.abs(receivedVnd - expectedVnd) > 500) {
    console.warn(`[SePay] ${orderCode}: số tiền không khớp (cần ${expectedVnd}, nhận ${receivedVnd})`);
    return NextResponse.json({ ok: true, message: "amount mismatch" });
  }

  // Chống trùng txHash (referenceCode của ngân hàng)
  const txHash = String(referenceCode || "").trim();
  if (txHash) {
    const used = await prisma.depositOrder.findUnique({ where: { txHash } });
    if (used && used.id !== order.id) {
      return NextResponse.json({ ok: true, message: "txHash already used" });
    }
  }

  // Cộng tiền
  try {
    // Điều kiện status=PENDING trong cùng transaction → SePay gửi lại webhook cũng không cộng 2 lần.
    const credited = await withRetry(() =>
      prisma.$transaction(async (tx) => {
        const res = await tx.depositOrder.updateMany({
          where: { id: order.id, status: "PENDING" },
          data: {
            status: "COMPLETED",
            confirmedAt: new Date(),
            txHash: txHash || undefined,
          },
        });
        if (res.count === 0) return false;
        await tx.user.update({
          where: { id: order.userId },
          data: { balance: { increment: order.amountUsd } },
        });
        return true;
      })
    );
    if (!credited) {
      return NextResponse.json({ ok: true, message: "order already processed" });
    }
  } catch (err) {
    console.error(`[SePay] ${orderCode}: cộng tiền lỗi`, err);
    return NextResponse.json({ error: "database error" }, { status: 500 });
  }

  await createNotification({
    userId: order.userId,
    type: "DEPOSIT",
    amount: order.amountUsd,
    href: `/nap-tien/${order.code}`,
  });

  revalidatePath("/nap-tien");
  revalidatePath("/admin/deposits");

  return NextResponse.json({
    ok: true,
    message: "credited",
    order: orderCode,
    amount: order.amountUsd,
  });
}
