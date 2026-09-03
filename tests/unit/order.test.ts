import { describe, expect, it } from 'vitest';
import { calculateTotals, priceCart } from '@/lib/commerce/order';

describe('integer-cent order policy', () => {
  it('applies the free-shipping threshold exactly', () => {
    expect(calculateTotals(7499, 'standard', 'CA').deliveryCents).toBe(699);
    expect(calculateTotals(7500, 'standard', 'CA').deliveryCents).toBe(0);
    expect(calculateTotals(7500, 'express', 'CA').deliveryCents).toBe(1499);
  });
  it('rounds illustrative tax once, including delivery', () => {
    expect(calculateTotals(1800, 'standard', 'US')).toEqual({
      subtotalCents: 1800,
      deliveryCents: 699,
      taxCents: 200,
      totalCents: 2699,
    });
  });
  it.each([-1, 1.5, NaN, Infinity])('rejects invalid cents %s', (value) => {
    expect(() => calculateTotals(value, 'standard', 'CA')).toThrow(RangeError);
  });
  it('uses catalogue prices and aggregates duplicate lines', () => {
    expect(
      priceCart([
        { slug: 'aster-task-lamp', quantity: 1 },
        { slug: 'aster-task-lamp', quantity: 2 },
      ]),
    ).toBe(44400);
  });
  it('prevents duplicate-line stock bypass', () => {
    expect(() =>
      priceCart([
        { slug: 'orbit-anc-headphones', quantity: 4 },
        { slug: 'orbit-anc-headphones', quantity: 4 },
      ]),
    ).toThrow('Only 7');
  });
  it('rejects unknown products and aggregate limits', () => {
    expect(() => priceCart([{ slug: 'unknown', quantity: 1 }])).toThrow(
      'no longer available',
    );
    expect(() =>
      priceCart([
        { slug: 'aster-task-lamp', quantity: 6 },
        { slug: 'aster-task-lamp', quantity: 5 },
      ]),
    ).toThrow('at most 10');
  });
});
