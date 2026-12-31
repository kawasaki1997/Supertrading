/** Chú thích nhỏ dưới tên sản phẩm, theo danh mục. Danh mục khác không có chú thích. */
export function productNote(categorySlug: string): string | null {
  if (categorySlug === "blox-under-2800") return "Not max level (under 2800)";
  return categorySlug.startsWith("blox-fruits-") ? "Max level 2800" : null;
}
