import { describe, expect, it } from 'vitest';

import { searchProducts } from '@/lib/commerce/catalogue';

describe('searchProducts', () => {
  it('searches across product names, categories, materials, and features', () => {
    const result = searchProducts({ query: 'replaceable' });

    expect(result.items.map((product) => product.slug)).toEqual(
      expect.arrayContaining([
        'aster-task-lamp',
        'orbit-anc-headphones',
        'tide-insulated-bottle',
      ]),
    );
  });

  it('combines category filters with deterministic price sorting', () => {
    const result = searchProducts({
      category: 'Carry',
      sort: 'price-asc',
      pageSize: 24,
    });

    expect(result.items.every((product) => product.category === 'Carry')).toBe(
      true,
    );
    expect(result.items.map((product) => product.priceCents)).toEqual(
      [...result.items]
        .map((product) => product.priceCents)
        .sort((a, b) => a - b),
    );
  });

  it('clamps out-of-range pages and reports connection metadata', () => {
    const result = searchProducts({ page: 99, pageSize: 6 });

    expect(result.page).toBe(3);
    expect(result.totalItems).toBe(15);
    expect(result.totalPages).toBe(3);
    expect(result.items).toHaveLength(3);
  });

  it('returns an empty connection without producing page zero', () => {
    const result = searchProducts({ query: 'does-not-exist' });

    expect(result.items).toEqual([]);
    expect(result.page).toBe(1);
    expect(result.totalPages).toBe(1);
  });
});
