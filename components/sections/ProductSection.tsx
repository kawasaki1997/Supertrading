import type { UICategory } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { getT } from "@/lib/i18n";

export async function ProductSection({ category }: { category: UICategory }) {
  const t = await getT();
  // Hiện đủ mọi sản phẩm của danh mục ngay trên trang chủ (không cần "Xem tất cả").
  const shown = category.products;

  return (
    <section id={category.slug} className="scroll-mt-28">
      {/* Header */}
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="h-8 w-1 rounded-full bg-gradient-to-b from-gold-300 to-royal-500" />
          <div>
            <h2 className="font-display text-xl font-bold tracking-wide text-parchment sm:text-2xl">
              {category.title}
            </h2>
            <p className="mt-0.5 font-serif text-sm text-parchment-dim">
              {category.subtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Grid */}
      {shown.length === 0 ? (
        <p className="rounded-2xl glass px-4 py-8 text-center text-sm text-muted">
          {t("shop.noProducts")}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {shown.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
