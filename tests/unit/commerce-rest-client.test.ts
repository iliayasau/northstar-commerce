import { randomUUID } from 'node:crypto';
import { POST as orderPost } from '@/app/api/orders/route';
import { POST as deliveryPost } from '@/app/api/delivery/quote/route';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  placeOrder,
  requestDeliveryQuote,
} from '@/lib/integrations/commerce-rest-client';

const input = {
  postalCode: 'M5V 2T6',
  country: 'CA' as const,
  subtotalCents: 5000,
};
const fallback = 'The commerce service could not complete the request.';

afterEach(() => vi.unstubAllGlobals());

describe('commerce REST response failures', () => {
  it('shows a stable message when an upstream proxy returns HTML', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response('<html>Service unavailable</html>', { status: 503 }),
        ),
    );
    await expect(requestDeliveryQuote(input)).rejects.toThrow(fallback);
  });

  it('shows a stable message when the response body is null', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json(null, { status: 503 })),
    );
    await expect(requestDeliveryQuote(input)).rejects.toThrow(fallback);
  });

  it('keeps useful JSON errors supplied by the commerce API', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          Response.json({ message: 'Check the postal code.' }, { status: 400 }),
        ),
    );
    await expect(requestDeliveryQuote(input)).rejects.toThrow(
      'Check the postal code.',
    );
  });

  it('returns an unchanged valid JSON response', async () => {
    const quote = { destination: 'M5V 2T6, CA', options: [] };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(quote)));
    await expect(requestDeliveryQuote(input)).resolves.toEqual(quote);
  });

  it('rejects a successful quote with malformed options', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({
          destination: 'CA',
          options: [{ id: 'standard', label: 'Standard', priceCents: '500' }],
        }),
      ),
    );
    await expect(requestDeliveryQuote(input)).rejects.toThrow(fallback);
  });

  it('rejects a malformed successful order receipt before checkout can clear the bag', async () => {
    const address = {
      firstName: 'Alex',
      lastName: 'Morgan',
      email: 'alex@example.com',
      line1: '100 Demo Street',
      city: 'Toronto',
      region: 'ON',
      postalCode: 'M5V 2T6',
      country: 'CA' as const,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({
          orderId: 'NS-DEMO',
          status: 'confirmed',
          totals: {},
        }),
      ),
    );
    await expect(
      placeOrder({
        address,
        deliveryOption: 'standard',
        lines: [{ slug: 'aster-task-lamp', quantity: 1 }],
        idempotencyKey: 'test-order-key',
      }),
    ).rejects.toThrow(fallback);
  });

  it('rejects duplicate delivery method identifiers returned by the quote API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (_url, init) => {
        const response = await deliveryPost(
          new Request('http://localhost/api/delivery/quote', init),
        );
        const body = (await response.json()) as Awaited<
          ReturnType<typeof requestDeliveryQuote>
        >;
        return Response.json({
          ...body,
          options: [body.options[0], body.options[0]],
        });
      }),
    );
    await expect(requestDeliveryQuote(input)).rejects.toThrow(fallback);
  });

  it('rejects contradictory receipt totals and recovers with the same idempotency key', async () => {
    const order = {
      address: {
        firstName: 'Alex',
        lastName: 'Morgan',
        email: 'alex@example.com',
        line1: '100 Demo Street',
        city: 'Toronto',
        region: 'ON',
        postalCode: 'M5V 2T6',
        country: 'CA' as const,
      },
      deliveryOption: 'standard' as const,
      lines: [{ slug: 'aster-task-lamp', quantity: 1 }],
      idempotencyKey: randomUUID(),
    };
    let first = true;
    let reference = '';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (_url, init) => {
        const response = await orderPost(
          new Request('http://localhost/api/orders', init),
        );
        if (!first) {
          expect(response.headers.get('Idempotency-Replayed')).toBe('true');
          return response;
        }
        first = false;
        const receipt = (await response.json()) as Awaited<
          ReturnType<typeof placeOrder>
        >;
        reference = receipt.orderId;
        return Response.json(
          { ...receipt, totals: { ...receipt.totals, totalCents: 0 } },
          { status: 201 },
        );
      }),
    );
    await expect(placeOrder(order)).rejects.toThrow(fallback);
    await expect(placeOrder(order)).resolves.toMatchObject({
      orderId: reference,
      totals: { totalCents: 16724 },
    });
  });

  it('rejects an empty successful response rather than presenting invalid data', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
    );
    await expect(requestDeliveryQuote(input)).rejects.toThrow(fallback);
  });
});
