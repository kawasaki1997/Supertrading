// Tạo 3 danh mục + 60 sản phẩm Blox Fruits Account từ prisma/blox-fruits-accounts.json.
// Chạy lại an toàn: danh mục tìm theo slug, sản phẩm tìm theo tên trong danh mục — đã có thì bỏ qua.
// Chạy: node prisma/seed-blox-fruits.cjs        (thêm --dry để chỉ xem, không ghi)
const path = require("path");
const { PrismaClient } = require("@prisma/client");

const dry = process.argv.includes("--dry");
const groups = require(path.join(__dirname, "blox-fruits-accounts.json"));
const prisma = new PrismaClient();

(async () => {
  let made = 0, skipped = 0;
  for (const g of groups) {
    let cat = await prisma.category.findUnique({ where: { slug: g.slug } });
    if (!cat && !dry) {
      cat = await prisma.category.create({
        data: { slug: g.slug, title: g.title, subtitle: "", order: g.order },
      });
    }
    console.log(`${cat ? "✓" : "+"} ${g.title}`);
    const existing = cat
      ? new Set((await prisma.product.findMany({ where: { categoryId: cat.id }, select: { name: true } })).map((p) => p.name))
      : new Set();
    const todo = g.products.filter((p) => !existing.has(p.name));
    skipped += g.products.length - todo.length;
    if (!dry && todo.length) {
      await prisma.product.createMany({
        data: todo.map((p) => ({
          categoryId: cat.id,
          name: p.name,
          price: p.price,
          stock: 0,
          image: p.image,
          order: p.order,
          deliveryType: "AUTO",
          autoSyncStock: true, // kho = số tài khoản còn trống
        })),
      });
    }
    made += todo.length;
  }
  console.log(`${dry ? "[dry] sẽ tạo" : "đã tạo"} ${made} sản phẩm, bỏ qua ${skipped} (đã có).`);
  await prisma.$disconnect();
})().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
