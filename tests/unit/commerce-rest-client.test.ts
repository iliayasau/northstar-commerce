import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestDeliveryQuote } from '@/lib/integrations/commerce-rest-client';

const input = { postalCode: 'M5V 2T6', country: 'CA' as const, subtotalCents: 5000 };
const fallback = 'The commerce service could not complete the request.';

afterEach(() => vi.unstubAllGlobals());

describe('commerce REST response failures', () => {
  it('shows a stable message when an upstream proxy returns HTML', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>Service unavailable</html>', { status: 503 })));
    await expect(requestDeliveryQuote(input)).rejects.toThrow(fallback);
  });

  it('shows a stable message when the response body is null', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(null, { status: 503 })));
    await expect(requestDeliveryQuote(input)).rejects.toThrow(fallback);
  });

  it('keeps useful JSON errors supplied by the commerce API', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ message: 'Check the postal code.' }, { status: 400 })));
    await expect(requestDeliveryQuote(input)).rejects.toThrow('Check the postal code.');
  });

  it('returns an unchanged valid JSON response', async () => {
    const quote = { destination: 'M5V 2T6, CA', options: [] };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(quote)));
    await expect(requestDeliveryQuote(input)).resolves.toEqual(quote);
  });

  it('rejects an empty successful response rather than presenting invalid data', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(requestDeliveryQuote(input)).rejects.toThrow(fallback);
  });
});
