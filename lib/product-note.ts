/** Chú thích nhỏ dưới tên sản phẩm, theo danh mục. Danh mục khác không có chú thích. */
export function productNote(categorySlug: string): string | null {
  return categorySlug.startsWith("blox-fruits-") ? "Max level 2800" : null;
}
