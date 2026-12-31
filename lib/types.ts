export type UIProduct = {
  id: string;
  name: string;
  price: number;
  oldPrice: number | null;
  stock: number;
  sold: number;
  badge: string | null;
  image: string | null;
  deliveryType: string; // AUTO | MANUAL
  note?: string | null; // chú thích nhỏ dưới tên, vd "Max level 2800"
  promo?: string | null; // vd "Buy 100+ get 10% off" (chỉ hiển thị)
};

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  balance: number;
  role: string;
};

export type UICategory = {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  products: UIProduct[];
};
