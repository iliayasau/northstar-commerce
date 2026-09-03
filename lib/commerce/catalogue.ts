import { products } from './products';
import type {
  ProductConnection,
  ProductSearchInput,
  ProductSort,
} from './types';

const DEFAULT_PAGE_SIZE = 6;
const MAX_PAGE_SIZE = 24;
const SORTS: ProductSort[] = ['featured', 'price-asc', 'price-desc', 'rating'];

function normalizeSort(sort: string | undefined): ProductSort {
  return SORTS.includes(sort as ProductSort)
    ? (sort as ProductSort)
    : 'featured';
}

export function searchProducts(
  input: ProductSearchInput = {},
): ProductConnection {
  const query = input.query?.trim().toLocaleLowerCase() ?? '';
  const category = input.category?.trim().toLocaleLowerCase() ?? '';
  const pageSize = Math.min(
    Math.max(input.pageSize ?? DEFAULT_PAGE_SIZE, 1),
    MAX_PAGE_SIZE,
  );
  const sort = normalizeSort(input.sort);

  const filtered = products.filter((product) => {
    const matchesCategory =
      !category || product.category.toLocaleLowerCase() === category;
    const searchableText = [
      product.name,
      product.category,
      product.description,
      ...product.materials,
      ...product.features,
    ]
      .join(' ')
      .toLocaleLowerCase();

    return matchesCategory && (!query || searchableText.includes(query));
  });

  filtered.sort((left, right) => {
    if (sort === 'price-asc') return left.priceCents - right.priceCents;
    if (sort === 'price-desc') return right.priceCents - left.priceCents;
    if (sort === 'rating') {
      return right.rating - left.rating || right.reviewCount - left.reviewCount;
    }
    return left.featuredRank - right.featuredRank;
  });

  const totalItems = filtered.length;
  const totalPages = Math.max(Math.ceil(totalItems / pageSize), 1);
  const requestedPage = Math.max(input.page ?? 1, 1);
  const page = Math.min(requestedPage, totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize),
    page,
    pageSize,
    totalItems,
    totalPages,
  };
}
