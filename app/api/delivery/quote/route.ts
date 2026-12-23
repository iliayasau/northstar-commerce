import { NextResponse } from 'next/server';
import { z } from 'zod';
import { deliveryPriceCents } from '@/lib/commerce/order';
import { validPostalCode } from '@/lib/commerce/validation';

export const runtime = 'nodejs';

const quoteRequestSchema = z.object({
  postalCode: z.string().trim().min(3).max(16),
  country: z.enum(['CA', 'US']),
  subtotalCents: z.number().int().min(0).max(5_000_000),
});

export async function POST(request: Request) {
  const parsed = quoteRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (
    !parsed.success ||
    !validPostalCode(parsed.data.postalCode, parsed.data.country)
  ) {
    return NextResponse.json(
      {
        message:
          'Check the postal or ZIP code for the selected country and try again.',
      },
      { status: 400 },
    );
  }

  return NextResponse.json(
    {
      destination: `${parsed.data.postalCode.toUpperCase()}, ${parsed.data.country}`,
      options: [
        {
          id: 'standard',
          label: 'Tracked standard',
          priceCents: deliveryPriceCents(parsed.data.subtotalCents, 'standard'),
          estimatedDays: { min: 3, max: 5 },
          carbonNeutral: true,
        },
        {
          id: 'express',
          label: 'Priority express',
          priceCents: deliveryPriceCents(parsed.data.subtotalCents, 'express'),
          estimatedDays: { min: 1, max: 2 },
          carbonNeutral: false,
        },
      ],
    },
    { headers: { 'Cache-Control': 'private, max-age=60' } },
  );
}
