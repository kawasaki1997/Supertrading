// Dùng được ở cả client lẫn server (không import prisma).
export type RangeKey = "today" | "yesterday" | "7d" | "30d" | "all";
export const RANGES: { key: RangeKey; label: string }[] = [
  { key: "today", label: "Hôm nay" },
  { key: "yesterday", label: "Hôm qua" },
  { key: "7d", label: "7 ngày" },
  { key: "30d", label: "30 ngày" },
  { key: "all", label: "Tất cả" },
];
