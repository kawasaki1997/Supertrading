import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma, withRetry } from "@/lib/db";
import { isAuthed } from "@/lib/auth";
import { createNotification } from "@/lib/notify";

export async function POST(req: NextRequest) {
  // proxy.ts chỉ bảo vệ trang /admin, KHÔNG bảo vệ /api/admin → phải tự kiểm tra ở đây.
  if (!(await isAuthed())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const { depositId } = await req.json();

    if (!depositId || typeof depositId !== "string") {
      return NextResponse.json({ error: "Missing depositId" }, { status: 400 });
    }

    const deposit = await prisma.depositOrder.findUnique({ where: { id: depositId } });

    if (!deposit) {
      return NextResponse.json({ error: "Deposit not found" }, { status: 404 });
    }

    if (deposit.status !== "PENDING") {
      return NextResponse.json({ error: "Deposit already processed" }, { status: 400 });
    }

    // Luôn cộng cho chủ lệnh nạp (không tin userId do client gửi lên).
    // updateMany có điều kiện status=PENDING → bấm 2 lần cũng chỉ cộng 1 lần.
    const credited = await withRetry(() =>
      prisma.$transaction(async (tx) => {
        const res = await tx.depositOrder.updateMany({
          where: { id: depositId, status: "PENDING" },
          data: { status: "COMPLETED", confirmedAt: new Date() },
        });
        if (res.count === 0) return false;
        await tx.user.update({
          where: { id: deposit.userId },
          data: { balance: { increment: deposit.amountUsd } },
        });
        return true;
      }),
    );

    if (!credited) {
      return NextResponse.json({ error: "Deposit already processed" }, { status: 400 });
    }

    await createNotification({
      userId: deposit.userId,
      type: "DEPOSIT",
      amount: deposit.amountUsd,
      href: `/nap-tien/${deposit.code}`,
    });
    revalidatePath("/admin/deposits");
    revalidatePath("/nap-tien");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Approve deposit error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
