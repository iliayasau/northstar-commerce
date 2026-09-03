'use client';

import { useState } from 'react';
import { Check, Plus } from 'lucide-react';

import { useCart } from './cart-provider';
import { Button } from '@/components/ui/button';
import { getProductBySlug } from '@/lib/commerce/products';

export function AddToCartButton({
  slug,
  className = '',
}: {
  slug: string;
  className?: string;
}) {
  const { addItem, lines } = useCart();
  const product = getProductBySlug(slug);
  const atLimit = (lines.find((line) => line.slug === slug)?.quantity ?? 0) >= Math.min(10, product?.stock ?? 0);
  const [added, setAdded] = useState(false);

  return (
    <Button
      className={className}
      disabled={atLimit}
      onClick={() => {
        addItem(slug);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1600);
      }}
      aria-live="polite"
    >
      {added ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
      {atLimit ? 'Bag limit reached' : added ? 'Added' : 'Add to bag'}
    </Button>
  );
}
