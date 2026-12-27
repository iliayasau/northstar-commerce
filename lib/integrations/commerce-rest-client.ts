import type { AddressInput, CartLineInput } from '@/lib/commerce/types';

export type DeliveryOption = {
  id: 'standard' | 'express';
  label: string;
  priceCents: number;
  estimatedDays: { min: number; max: number };
  carbonNeutral: boolean;
};

type DeliveryQuote = {
  destination: string;
  options: DeliveryOption[];
};

type ConfirmedOrder = {
  orderId: string;
  status: 'confirmed';
  totals: {
    subtotalCents: number;
    deliveryCents: number;
    taxCents: number;
    totalCents: number;
  };
};

async function readJson<T>(response: Response): Promise<T> {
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
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new Error(fallback);
  }
  return body as T;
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
  return readJson<DeliveryQuote>(response);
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
  return readJson<ConfirmedOrder>(response);
}
