import { describe, expect, it } from 'vitest';
import { GET, POST as graphqlPost } from '@/app/api/graphql/route';
import { POST as orderPost } from '@/app/api/orders/route';
import { POST as quotePost } from '@/app/api/delivery/quote/route';

const order = {
  address: {
    firstName: 'Alex',
    lastName: 'Morgan',
    email: 'alex@example.com',
    line1: '100 Demo Street',
    city: 'Toronto',
    region: 'ON',
    postalCode: 'M5V 2T6',
    country: 'CA',
  },
  deliveryOption: 'standard',
  lines: [{ slug: 'aster-task-lamp', quantity: 1 }],
};
function request(body: unknown, key = 'failure-test-key') {
  return new Request('http://localhost/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(body),
  });
}

describe('REST failure contracts', () => {
  it('requires a bounded request key', async () => {
    expect((await orderPost(request(order, ''))).status).toBe(400);
  });
  it('rejects empty carts and client-supplied prices', async () => {
    expect((await orderPost(request({ ...order, lines: [] }))).status).toBe(
      400,
    );
    expect(
      (
        await orderPost(
          request({
            ...order,
            lines: [{ slug: 'aster-task-lamp', quantity: 1, priceCents: 1 }],
          }),
        )
      ).status,
    ).toBe(400);
  });
  it('rejects country/postal mismatch', async () => {
    expect(
      (
        await orderPost(
          request({ ...order, address: { ...order.address, country: 'US' } }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await quotePost(
          request({ country: 'CA', postalCode: '12345', subtotalCents: 5000 }),
        )
      ).status,
    ).toBe(400);
  });
  it('rejects unknown products and insufficient stock', async () => {
    expect(
      (
        await orderPost(
          request({ ...order, lines: [{ slug: 'unknown', quantity: 1 }] }),
        )
      ).status,
    ).toBe(409);
    expect(
      (
        await orderPost(
          request({
            ...order,
            lines: [{ slug: 'orbit-anc-headphones', quantity: 8 }],
          }),
        )
      ).status,
    ).toBe(409);
  });
  it('replays the same request but rejects key reuse with changed input', async () => {
    const key = 'replay-conflict-test';
    const first = await orderPost(request(order, key));
    const replay = await orderPost(request(order, key));
    expect(first.status).toBe(201);
    expect(replay.headers.get('Idempotency-Replayed')).toBe('true');
    expect(await first.json()).toEqual(await replay.json());
    expect(
      (await orderPost(request({ ...order, deliveryOption: 'express' }, key)))
        .status,
    ).toBe(409);
  });
  it('handles malformed JSON', async () => {
    expect(
      (
        await orderPost(
          new Request('http://localhost/api/orders', {
            method: 'POST',
            headers: { 'Idempotency-Key': 'bad-json-key' },
            body: '{',
          }),
        )
      ).status,
    ).toBe(400);
  });
});

describe('GraphQL failure contracts', () => {
  it('requires POST', () => {
    expect(GET().status).toBe(405);
  });
  it('reports schema errors without data', async () => {
    const response = await graphqlPost(
      request({ query: '{ products { missingField } }' }),
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toHaveProperty('errors');
  });
  it('returns null for a missing product', async () => {
    const response = await graphqlPost(
      request({ query: '{ product(slug:"unknown") { name } }' }),
    );
    expect(await response.json()).toEqual({ data: { product: null } });
  });
});
