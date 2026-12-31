import { z } from 'zod';
import type { AddressInput, CartLineInput } from '@/lib/commerce/types';

const moneySchema = z.number().int().nonnegative();
const deliveryOptionSchema = z.object({
  id: z.enum(['standard', 'express']),
  label: z.string().min(1),
  priceCents: moneySchema,
  estimatedDays: z
    .object({
      min: z.number().int().nonnegative(),
      max: z.number().int().nonnegative(),
    })
    .refine(({ min, max }) => min <= max),
  carbonNeutral: z.boolean(),
});

export type DeliveryOption = z.infer<typeof deliveryOptionSchema>;

const deliveryQuoteSchema = z.object({
  destination: z.string().min(1),
  options: z
    .array(deliveryOptionSchema)
    .refine(
      (options) => new Set(options.map(({ id }) => id)).size === options.length,
    ),
});

const confirmedOrderSchema = z.object({
  orderId: z.string().min(1),
  status: z.literal('confirmed'),
  totals: z
    .object({
      subtotalCents: moneySchema,
      deliveryCents: moneySchema,
      taxCents: moneySchema,
      totalCents: moneySchema,
    })
    .refine(
      ({ subtotalCents, deliveryCents, taxCents, totalCents }) =>
        subtotalCents + deliveryCents + taxCents === totalCents,
    ),
});

async function readJson<T>(
  response: Response,
  schema: z.ZodType<T>,
): Promise<T> {
  const fallback = 'The commerce service could not complete the request.';
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      body !== null &&
      typeof body === 'object' &&
      'message' in body &&
      typeof body.message === 'string' &&
      body.message.trim()
        ? body.message
        : fallback;
    throw new Error(message);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new Error(fallback);
  return parsed.data;
}

export async function requestDeliveryQuote(input: {
  postalCode: string;
  country: 'CA' | 'US';
  subtotalCents: number;
}) {
  const response = await fetch('/api/delivery/quote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return readJson(response, deliveryQuoteSchema);
}

export async function placeOrder(input: {
  address: AddressInput;
  deliveryOption: DeliveryOption['id'];
  lines: CartLineInput[];
  idempotencyKey: string;
}) {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': input.idempotencyKey,
    },
    body: JSON.stringify({
      address: input.address,
      deliveryOption: input.deliveryOption,
      lines: input.lines,
    }),
  });
  return readJson(response, confirmedOrderSchema);
}
