import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyMoMoSignature } from "@/lib/momo";
import { withRetry } from "@/lib/db";
import { createNotification } from "@/lib/notify";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Verify signature
    if (!verifyMoMoSignature(body)) {
      console.error("Invalid MoMo signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const { orderId, resultCode, amount, transId } = body;

    // resultCode = 0 nghĩa là thanh toán thành công
    if (resultCode !== 0) {
      console.log(`MoMo payment failed for ${orderId}, resultCode: ${resultCode}`);
      return NextResponse.json({ status: "failed" });
    }

    // Tìm deposit order theo code
    const deposit = await prisma.depositOrder.findFirst({
      where: { code: orderId },
    });

    if (!deposit) {
      console.error(`Deposit not found: ${orderId}`);
      return NextResponse.json({ error: "Deposit not found" }, { status: 404 });
    }

    if (deposit.method !== "MOMO") {
      return NextResponse.json({ error: "Not a MoMo deposit" }, { status: 400 });
    }

    if (deposit.status !== "PENDING") {
      console.log(`Deposit ${orderId} already processed (${deposit.status})`);
      return NextResponse.json({ status: "already_processed" });
    }

    // Verify amount
    const expectedVND = Math.round(deposit.amountUsd / 0.00004);
    if (Number(amount) !== expectedVND) {
      console.error(`Amount mismatch for ${orderId}: expected ${expectedVND}, got ${amount}`);
      return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
    }

    // Cộng tiền — điều kiện PENDING để MoMo gửi lại IPN cũng không cộng 2 lần.
    const credited = await withRetry(() =>
      prisma.$transaction(async (tx) => {
        const res = await tx.depositOrder.updateMany({
          where: { id: deposit.id, status: "PENDING" },
          data: {
            status: "COMPLETED",
            confirmedAt: new Date(),
            txHash: transId ? String(transId) : undefined, // Lưu MoMo transId vào txHash
          },
        });
        if (res.count === 0) return false;

        await tx.user.update({
          where: { id: deposit.userId },
          data: { balance: { increment: deposit.amountUsd } },
        });
        return true;
      })
    );
    if (!credited) return NextResponse.json({ status: "already_processed" });

    await createNotification({
      userId: deposit.userId,
      type: "DEPOSIT",
      amount: deposit.amountUsd,
      href: `/nap-tien/${deposit.code}`,
    });

    console.log(`✅ MoMo deposit ${orderId} completed, credited ${deposit.amountUsd} USD`);

    return NextResponse.json({ status: "success" });
  } catch (error) {
    console.error("MoMo IPN error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
