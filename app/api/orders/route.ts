import { createHash, randomUUID } from 'node:crypto';

import { NextResponse } from 'next/server';

import { products } from '@/lib/commerce/products';
import { orderSchema } from '@/lib/commerce/validation';

export const runtime = 'nodejs';

const DELIVERY_PRICE = { standard: 699, express: 1499 } as const;

export async function POST(request: Request) {
  const parsed = orderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'The order could not be validated.', issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const catalogue = new Map(products.map((product) => [product.slug, product]));
  let subtotalCents = 0;

  for (const line of parsed.data.lines) {
    const product = catalogue.get(line.slug);
    if (!product) {
      return NextResponse.json(
        { message: `Product “${line.slug}” is no longer available.` },
        { status: 409 },
      );
    }
    if (line.quantity > product.stock) {
      return NextResponse.json(
        { message: `Only ${product.stock} units of ${product.name} remain.` },
        { status: 409 },
      );
    }
    subtotalCents += product.priceCents * line.quantity;
  }

  const deliveryCents =
    parsed.data.deliveryOption === 'standard' && subtotalCents >= 7500
      ? 0
      : DELIVERY_PRICE[parsed.data.deliveryOption];
  const taxRate = parsed.data.address.country === 'CA' ? 0.13 : 0.08;
  const taxCents = Math.round((subtotalCents + deliveryCents) * taxRate);
  const idempotencyKey = request.headers.get('Idempotency-Key');
  const idFragment = idempotencyKey
    ? createHash('sha256').update(idempotencyKey).digest('hex').slice(0, 10)
    : randomUUID().replaceAll('-', '').slice(0, 10);
  const orderId = `NS-${idFragment.toUpperCase()}`;

  return NextResponse.json(
    {
      orderId,
      status: 'confirmed',
      totals: {
        subtotalCents,
        deliveryCents,
        taxCents,
        totalCents: subtotalCents + deliveryCents + taxCents,
      },
      delivery: {
        option: parsed.data.deliveryOption,
        recipient: `${parsed.data.address.firstName} ${parsed.data.address.lastName}`,
        postalCode: parsed.data.address.postalCode.toUpperCase(),
      },
    },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  );
}
