import { describe, expect, it } from 'vitest';

import { POST as quotePost } from '@/app/api/delivery/quote/route';
import { POST as orderPost } from '@/app/api/orders/route';

const address = {
  firstName: 'Alex',
  lastName: 'Morgan',
  email: 'alex@example.com',
  line1: '100 Demo Street',
  city: 'Toronto',
  region: 'ON',
  postalCode: 'M5V 2T6',
  country: 'CA',
};

function post(path: string, body: unknown, key?: string) {
  return new Request(`http://localhost/api/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(key ? { 'Idempotency-Key': key } : {}),
    },
    body: JSON.stringify(body),
  });
}

describe('delivery quote and order pricing contract', () => {
  it.each([
    [7499, 699],
    [7500, 0],
  ])(
    'quotes the exact threshold (%i cents)',
    async (subtotalCents, standardPrice) => {
      const quote = await quotePost(
        post('delivery/quote', {
          postalCode: address.postalCode,
          country: address.country,
          subtotalCents,
        }),
      );
      expect(quote.status).toBe(200);
      const body = (await quote.json()) as {
        options: Array<{ id: 'standard' | 'express'; priceCents: number }>;
      };
      expect(body.options).toEqual([
        expect.objectContaining({ id: 'standard', priceCents: standardPrice }),
        expect.objectContaining({ id: 'express', priceCents: 1499 }),
      ]);
    },
  );

  it.each([
    { slug: 'juniper-desk-organiser', subtotalCents: 7400, standard: 699 },
    { slug: 'woven-desk-mat', subtotalCents: 7600, standard: 0 },
  ])(
    'matches charged delivery on $slug',
    async ({ slug, subtotalCents, standard }) => {
      const quote = await quotePost(
        post('delivery/quote', {
          postalCode: address.postalCode,
          country: address.country,
          subtotalCents,
        }),
      );
      expect(quote.status).toBe(200);
      const body = (await quote.json()) as {
        options: Array<{ id: 'standard' | 'express'; priceCents: number }>;
      };
      expect(body.options).toEqual([
        expect.objectContaining({ id: 'standard', priceCents: standard }),
        expect.objectContaining({ id: 'express', priceCents: 1499 }),
      ]);

      for (const option of body.options) {
        const order = await orderPost(
          post(
            'orders',
            {
              address,
              lines: [{ slug, quantity: 1 }],
              deliveryOption: option.id,
            },
            `shipping-contract-${slug}-${option.id}`,
          ),
        );
        expect(order.status).toBe(201);
        expect(await order.json()).toMatchObject({
          totals: { subtotalCents, deliveryCents: option.priceCents },
        });
      }
    },
  );
});
