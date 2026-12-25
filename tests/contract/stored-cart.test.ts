import { describe, expect, it } from 'vitest';
import { POST as orderPost } from '@/app/api/orders/route';
import { parseStoredCart } from '@/lib/commerce/stored-cart';

describe('restore a persisted browser cart', () => {
  it('normalizes stale quantities and fields to an order accepted by the API', async () => {
    const lines = parseStoredCart(
      JSON.stringify([
        { slug: 'orbit-anc-headphones', quantity: 4, priceCents: 1 },
        { slug: 'orbit-anc-headphones', quantity: 5 },
        { slug: 'removed-product', quantity: 1 },
        { slug: 'aster-task-lamp', quantity: -1 },
      ]),
    );
    const response = await orderPost(
      new Request('http://localhost/api/orders', {
        method: 'POST',
        headers: {
          'Idempotency-Key': 'restore-stale-cart-test',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address: {
            firstName: 'Alex',
            lastName: 'Morgan',
            email: 'alex@example.com',
            line1: '100 King Street',
            city: 'Toronto',
            region: 'ON',
            postalCode: 'M5V 2T6',
            country: 'CA',
          },
          deliveryOption: 'standard',
          lines,
        }),
      }),
    );
    expect(response.status).toBe(201);
    expect(lines).toEqual([{ slug: 'orbit-anc-headphones', quantity: 7 }]);
    expect(await response.json()).toMatchObject({
      totals: { subtotalCents: 153300, deliveryCents: 0 },
    });
  });
});
