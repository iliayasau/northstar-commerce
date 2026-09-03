import { z } from 'zod';

export function validPostalCode(postalCode: string, country: 'CA' | 'US') {
  return country === 'CA'
    ? /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z][ -]?\d[ABCEGHJ-NPRSTV-Z]\d$/i.test(
        postalCode.trim(),
      )
    : /^\d{5}(-\d{4})?$/.test(postalCode.trim());
}

export const addressSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    email: z.email().max(160),
    line1: z.string().trim().min(3).max(160),
    line2: z.string().trim().max(160).optional(),
    city: z.string().trim().min(2).max(100),
    region: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(3).max(16),
    country: z.enum(['CA', 'US']),
  })
  .strict()
  .superRefine((address, context) => {
    if (!validPostalCode(address.postalCode, address.country)) {
      context.addIssue({
        code: 'custom',
        path: ['postalCode'],
        message: 'Enter a valid postal or ZIP code for the selected country.',
      });
    }
  });

export const cartLineSchema = z
  .object({
    slug: z.string().trim().min(1).max(120),
    quantity: z.number().int().min(1).max(10),
  })
  .strict();

export const orderSchema = z
  .object({
    address: addressSchema,
    deliveryOption: z.enum(['standard', 'express']),
    lines: z.array(cartLineSchema).min(1).max(30),
  })
  .strict();
