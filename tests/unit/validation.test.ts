import { describe, expect, it } from 'vitest';

import { orderSchema } from '@/lib/commerce/validation';

const validOrder = {
  address: {
    firstName: 'Alex',
    lastName: 'Morgan',
    email: 'alex@example.com',
    line1: '100 King Street',
    line2: '',
    city: 'Toronto',
    region: 'ON',
    postalCode: 'M5V 2T6',
    country: 'CA',
  },
  deliveryOption: 'standard',
  lines: [{ slug: 'aster-task-lamp', quantity: 1 }],
};

describe('orderSchema', () => {
  it('accepts a complete address and bounded cart quantities', () => {
    expect(orderSchema.safeParse(validOrder).success).toBe(true);
  });

  it('rejects invalid contact details and excessive quantities', () => {
    const result = orderSchema.safeParse({
      ...validOrder,
      address: { ...validOrder.address, email: 'not-an-email' },
      lines: [{ slug: 'aster-task-lamp', quantity: 99 }],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path.join('.'))).toEqual(
        expect.arrayContaining(['address.email', 'lines.0.quantity']),
      );
    }
  });
});
