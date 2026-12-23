import { getProductBySlug } from './products';
import type { CartLineInput } from './types';

export class OrderConflict extends Error {}

export function deliveryPriceCents(
  subtotalCents: number,
  delivery: 'standard' | 'express',
) {
  if (!Number.isSafeInteger(subtotalCents) || subtotalCents < 0) {
    throw new RangeError('Subtotal must be non-negative integer cents.');
  }
  return delivery === 'express' ? 1499 : subtotalCents >= 7500 ? 0 : 699;
}

/** All money is integer cents. Tax rates are illustrative demo policy, not a tax engine. */
export function calculateTotals(
  subtotalCents: number,
  delivery: 'standard' | 'express',
  country: 'CA' | 'US',
) {
  const deliveryCents = deliveryPriceCents(subtotalCents, delivery);
  const taxBasisPoints = country === 'CA' ? 1300 : 800;
  const taxCents = Math.round(
    ((subtotalCents + deliveryCents) * taxBasisPoints) / 10_000,
  );
  return {
    subtotalCents,
    deliveryCents,
    taxCents,
    totalCents: subtotalCents + deliveryCents + taxCents,
  };
}

export function priceCart(lines: CartLineInput[]) {
  const quantities = new Map<string, number>();
  for (const line of lines) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1) {
      throw new OrderConflict('Product quantities must be positive integers.');
    }
    quantities.set(line.slug, (quantities.get(line.slug) ?? 0) + line.quantity);
  }
  let subtotalCents = 0;
  for (const [slug, quantity] of quantities) {
    const product = getProductBySlug(slug);
    if (!product)
      throw new OrderConflict('A product in your bag is no longer available.');
    if (quantity > product.stock)
      throw new OrderConflict(
        `Only ${product.stock} units of ${product.name} remain.`,
      );
    if (quantity > 10)
      throw new OrderConflict('The demo supports at most 10 of each product.');
    subtotalCents += product.priceCents * quantity;
  }
  return subtotalCents;
}
