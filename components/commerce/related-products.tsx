'use client';

import { useEffect, useState } from 'react';

import { ProductCard } from './product-card';
import { Skeleton } from '@/components/ui/skeleton';
import type { Product } from '@/lib/commerce/types';
import { fetchRelatedProducts } from '@/lib/integrations/catalogue-graphql-client';

export function RelatedProducts({
  category,
  excludeSlug,
}: {
  category: string;
  excludeSlug: string;
}) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchRelatedProducts(category, { signal: controller.signal })
      .then((data) => {
        setProducts(
          data.products.items.filter((product) => product.slug !== excludeSlug).slice(0, 3),
        );
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') return;
        setError(true);
      });
    return () => controller.abort();
  }, [category, excludeSlug]);

  if (error) {
    return (
      <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
        Recommendations are temporarily unavailable. The product catalogue remains available.
      </p>
    );
  }

  if (!products) {
    return (
      <div className="grid gap-5 md:grid-cols-3" aria-label="Loading related products">
        {[0, 1, 2].map((item) => (
          <Skeleton key={item} className="aspect-[3/4] rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-3">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
