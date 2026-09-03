import { describe, expect, it } from 'vitest';

import { POST as graphqlPost } from '@/app/api/graphql/route';
import { POST as orderPost } from '@/app/api/orders/route';

describe('commerce API contracts', () => {
  it('returns a paginated product connection from GraphQL', async () => {
    const request = new Request('http://localhost/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          query Products($category: String!, $pageSize: Int!) {
            products(category: $category, pageSize: $pageSize) {
              totalItems
              items { slug name priceCents }
            }
          }
        `,
        variables: { category: 'Audio', pageSize: 1 },
      }),
    });

    const response = await graphqlPost(request);
    const body = (await response.json()) as {
      data: {
        products: { totalItems: number; items: Array<{ slug: string }> };
      };
    };

    expect(response.status).toBe(200);
    expect(body.data.products.totalItems).toBe(2);
    expect(body.data.products.items).toHaveLength(1);
  });

  it('calculates trusted totals and stable idempotent order references', async () => {
    const payload = {
      address: {
        firstName: 'Alex',
        lastName: 'Morgan',
        email: 'alex@example.com',
        line1: '100 King Street',
        line2: '',
        city: 'Toronto',
        region: 'ON',
        postalCode: 'M5V 2T6',
        country: 'CA',
      },
      deliveryOption: 'standard',
      lines: [{ slug: 'aster-task-lamp', quantity: 1 }],
    };
    const makeRequest = () =>
      new Request('http://localhost/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': 'contract-test-key',
        },
        body: JSON.stringify(payload),
      });

    const first = await orderPost(makeRequest());
    const second = await orderPost(makeRequest());
    const firstBody = (await first.json()) as {
      orderId: string;
      totals: {
        subtotalCents: number;
        deliveryCents: number;
        taxCents: number;
      };
    };
    const secondBody = (await second.json()) as { orderId: string };

    expect(first.status).toBe(201);
    expect(firstBody.orderId).toBe(secondBody.orderId);
    expect(firstBody.totals).toEqual({
      subtotalCents: 14800,
      deliveryCents: 0,
      taxCents: 1924,
      totalCents: 16724,
    });
  });
});
