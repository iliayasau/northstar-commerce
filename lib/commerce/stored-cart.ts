import type { CartLineInput } from './types';
import { getProductBySlug } from './products';

export function parseStoredCart(value: string | null): CartLineInput[] {
  if (!value) return [];

  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];

    const quantities = new Map<string, number>();
    for (const line of parsed) {
      if (typeof line !== 'object' || line === null) continue;
      const { slug, quantity } = line as Partial<CartLineInput>;
      if (
        typeof slug !== 'string' ||
        typeof quantity !== 'number' ||
        !Number.isSafeInteger(quantity) ||
        quantity <= 0
      )
        continue;

      const product = getProductBySlug(slug);
      if (!product || product.stock <= 0) continue;

      const limit = Math.min(product.stock, 10);
      quantities.set(
        slug,
        Math.min(
          limit,
          (quantities.get(slug) ?? 0) + Math.min(quantity, limit),
        ),
      );
    }
    return Array.from(quantities, ([slug, quantity]) => ({ slug, quantity }));
  } catch {
    return [];
  }
}
