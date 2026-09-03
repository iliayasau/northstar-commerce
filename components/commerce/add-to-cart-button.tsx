'use client';

import { useState } from 'react';
import { Check, Plus } from 'lucide-react';

import { useCart } from './cart-provider';
import { Button } from '@/components/ui/button';

export function AddToCartButton({
  slug,
  className = '',
}: {
  slug: string;
  className?: string;
}) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  return (
    <Button
      className={className}
      onClick={() => {
        addItem(slug);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1600);
      }}
      aria-live="polite"
    >
      {added ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
      {added ? 'Added' : 'Add to bag'}
    </Button>
  );
}
