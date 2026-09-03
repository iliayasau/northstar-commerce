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
  const body = (await response.json()) as T & { message?: string };
  if (!response.ok) {
    throw new Error(
      body.message ?? 'The commerce service could not complete the request.',
    );
  }
  return body;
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
