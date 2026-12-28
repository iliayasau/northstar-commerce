import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

import { AddToCartButton } from './add-to-cart-button';
import { ProductVisual } from './product-visual';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatMoney } from '@/lib/commerce/money';
import type { Product } from '@/lib/commerce/types';

export function ProductCard({ product }: { product: Omit<Product, 'featuredRank'> }) {
  return (
    <Card className="gap-0 rounded-2xl bg-card shadow-[0_18px_45px_rgb(17_47_42/6%)] ring-border transition-transform duration-200 hover:-translate-y-1">
      <Link
        href={`/products/${product.slug}`}
        className="group relative mx-3 mt-3 overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label={`View ${product.name}`}
      >
        <ProductVisual product={product} className="aspect-[4/3]" />
        {product.stock <= 10 ? (
          <Badge className="absolute left-3 top-3 bg-[#8b5d35] text-white">
            {product.stock} left
          </Badge>
        ) : null}
        <span className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-white/80 text-[#173b36] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </span>
      </Link>
      <CardHeader className="gap-2 px-4 pb-2 pt-4">
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>{product.category}</span>
          <span aria-label={`${product.rating} out of 5 stars`}>
            ★ {product.rating}{' '}
            <span className="text-muted-foreground">({product.reviewCount})</span>
          </span>
        </div>
        <CardTitle className="text-lg tracking-[-0.025em]">
          <Link className="hover:underline" href={`/products/${product.slug}`}>
            {product.name}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-4 px-4 pb-4">
        <span className="text-base font-semibold">{formatMoney(product.priceCents)}</span>
        <span className="text-xs text-[#467b67]">
          {product.stock > 10 ? 'Ready to ship' : 'Limited stock'}
        </span>
      </CardContent>
      <CardFooter className="border-t border-border/80 bg-muted/45 p-3">
        <AddToCartButton slug={product.slug} className="h-9 w-full rounded-lg" />
      </CardFooter>
    </Card>
  );
}
