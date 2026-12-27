import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/orders/route';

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

function request(key: string, data = order) {
  return new Request('http://localhost/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(data),
  });
}

afterEach(() => vi.useRealTimers());

describe('order replay capacity', () => {
  it('preserves unexpired receipts at capacity and accepts new keys after expiry', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2030-01-01T00:00:00Z'));
    const first = await POST(request('capacity-first'));
    expect(first.status).toBe(201);
    const receipt = await first.json();
    for (let index = 1; index < 200; index++) {
      expect((await POST(request(`capacity-${index}`))).status).toBe(201);
    }
    const overflow = await POST(request('capacity-overflow'));
    const replay = await POST(request('capacity-first'));
    expect(replay.status).toBe(200);
    expect(replay.headers.get('Idempotency-Replayed')).toBe('true');
    expect(await replay.json()).toEqual(receipt);
    expect(overflow.status).toBe(503);
    expect(overflow.headers.get('Cache-Control')).toBe('no-store');
    expect(overflow.headers.get('Retry-After')).toBe('900');
    expect(
      (
        await POST(
          request('capacity-first', { ...order, deliveryOption: 'express' }),
        )
      ).status,
    ).toBe(409);
    vi.setSystemTime(new Date('2030-01-01T00:15:00Z'));
    expect((await POST(request('capacity-overflow'))).status).toBe(201);
  });
});
