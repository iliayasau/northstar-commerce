import { createHash, randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  calculateTotals,
  OrderConflict,
  priceCart,
} from '@/lib/commerce/order';
import { orderSchema } from '@/lib/commerce/validation';

export const runtime = 'nodejs';

type Receipt = {
  orderId: string;
  status: 'confirmed';
  totals: ReturnType<typeof calculateTotals>;
};
// Deliberately ephemeral: one process/isolate, 15-minute replay window, no address storage.
const receipts = new Map<
  string,
  { fingerprint: string; receipt: Receipt; expiresAt: number }
>();
const REPLAY_WINDOW_MS = 15 * 60 * 1000;
const MAX_RECEIPTS = 200;

export async function POST(request: Request) {
  const key = request.headers.get('Idempotency-Key');
  if (!key || !/^[A-Za-z0-9_-]{8,128}$/.test(key)) {
    return NextResponse.json(
      { message: 'A valid Idempotency-Key header is required.' },
      { status: 400 },
    );
  }
  const parsed = orderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: 'Check the order fields and try again.',
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }
  const now = Date.now();
  for (const [storedKey, entry] of receipts) {
    if (entry.expiresAt <= now) receipts.delete(storedKey);
  }
  const fingerprint = createHash('sha256')
    .update(JSON.stringify(parsed.data))
    .digest('hex');
  const previous = receipts.get(key);
  if (previous) {
    if (previous.fingerprint !== fingerprint) {
      return NextResponse.json(
        {
          message:
            'This request key was already used for a different order. Start a new checkout.',
        },
        { status: 409 },
      );
    }
    return NextResponse.json(previous.receipt, {
      headers: { 'Cache-Control': 'no-store', 'Idempotency-Replayed': 'true' },
    });
  }
  try {
    const subtotalCents = priceCart(parsed.data.lines);
    if (receipts.size >= MAX_RECEIPTS) {
      const earliestExpiry = Math.min(
        ...Array.from(receipts.values(), (entry) => entry.expiresAt),
      );
      const retryAfter = Math.max(1, Math.ceil((earliestExpiry - now) / 1000));
      return NextResponse.json(
        {
          message:
            'Order confirmation is temporarily busy. Please try again later.',
        },
        {
          status: 503,
          headers: {
            'Cache-Control': 'no-store',
            'Retry-After': String(retryAfter),
          },
        },
      );
    }
    const receipt: Receipt = {
      orderId: `NS-${randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()}`,
      status: 'confirmed',
      totals: calculateTotals(
        subtotalCents,
        parsed.data.deliveryOption,
        parsed.data.address.country,
      ),
    };
    receipts.set(key, {
      fingerprint,
      receipt,
      expiresAt: now + REPLAY_WINDOW_MS,
    });
    return NextResponse.json(receipt, {
      status: 201,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    if (error instanceof OrderConflict) {
      return NextResponse.json({ message: error.message }, { status: 409 });
    }
    throw error;
  }
}
