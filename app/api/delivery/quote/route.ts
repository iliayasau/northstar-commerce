import { NextResponse } from 'next/server';
import { z } from 'zod';

export const runtime = 'nodejs';

const quoteRequestSchema = z.object({
  postalCode: z.string().trim().min(3).max(16),
  country: z.enum(['CA', 'US']),
  subtotalCents: z.number().int().min(0).max(5_000_000),
});

export async function POST(request: Request) {
  const parsed = quoteRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Check the delivery address and try again.', issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const isRemoteCanadianArea =
    parsed.data.country === 'CA' && /^[ABCEGHJKLMNPRSTVXY]/i.test(parsed.data.postalCode);
  const standardPrice = parsed.data.subtotalCents >= 7500 ? 0 : 699;

  return NextResponse.json(
    {
      destination: `${parsed.data.postalCode.toUpperCase()}, ${parsed.data.country}`,
      options: [
        {
          id: 'standard',
          label: 'Tracked standard',
          priceCents: standardPrice,
          estimatedDays: isRemoteCanadianArea ? { min: 4, max: 7 } : { min: 3, max: 5 },
          carbonNeutral: true,
        },
        {
          id: 'express',
          label: 'Priority express',
          priceCents: 1499,
          estimatedDays: isRemoteCanadianArea ? { min: 2, max: 4 } : { min: 1, max: 2 },
          carbonNeutral: false,
        },
      ],
    },
    { headers: { 'Cache-Control': 'private, max-age=60' } },
  );
}
