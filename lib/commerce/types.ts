export const PRODUCT_CATEGORIES = [
  'Workplace',
  'Audio',
  'Carry',
  'Home',
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  description: string;
  priceCents: number;
  rating: number;
  reviewCount: number;
  stock: number;
  featuredRank: number;
  color: string;
  materials: string[];
  features: string[];
};

export type ProductSort = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export type ProductSearchInput = {
  query?: string;
  category?: string;
  sort?: ProductSort;
  page?: number;
  pageSize?: number;
};

export type ProductConnection = {
  items: Product[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};

export type CartLineInput = {
  slug: string;
  quantity: number;
};

export type AddressInput = {
  firstName: string;
  lastName: string;
  email: string;
  line1: string;
  line2?: string;
  city: string;
  region: string;
  postalCode: string;
  country: 'CA' | 'US';
};
