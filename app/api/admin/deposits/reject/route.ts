import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { isAuthed } from "@/lib/auth";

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

    const res = await prisma.depositOrder.updateMany({
      where: { id: depositId, status: "PENDING" },
      // REJECTED là trạng thái cả web dùng (trước đây ghi "FAILED" nên hiển thị sai).
      data: { status: "REJECTED" },
    });

    if (res.count === 0) {
      return NextResponse.json({ error: "Deposit not found or already processed" }, { status: 400 });
    }

    revalidatePath("/admin/deposits");
    revalidatePath("/nap-tien");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Reject deposit error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
