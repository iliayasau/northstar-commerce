import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Check, ChevronRight, PackageCheck, RotateCcw, ShieldCheck } from 'lucide-react';

import { AddToCartButton } from '@/components/commerce/add-to-cart-button';
import { ProductVisual } from '@/components/commerce/product-visual';
import { RelatedProducts } from '@/components/commerce/related-products';
import { SiteFooter } from '@/components/commerce/site-footer';
import { SiteHeader } from '@/components/commerce/site-header';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { formatMoney } from '@/lib/commerce/money';
import { getProductBySlug, products } from '@/lib/commerce/products';
import { cn } from '@/lib/utils';

type ProductPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: 'Product not found' };

  return {
    title: product.name,
    description: product.description,
    openGraph: {
      title: `${product.name} · Northstar Supply`,
      description: product.description,
      images: [],
    },
    twitter: {
      card: 'summary',
      title: `${product.name} · Northstar Supply`,
      description: product.description,
      images: [],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  return (
    <main className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-5 py-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-7 flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground hover:underline">Catalogue</Link>
          <ChevronRight className="size-3.5" aria-hidden="true" />
          <span>{product.category}</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
          <span aria-current="page" className="truncate text-foreground">{product.name}</span>
        </nav>

        <section className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)] lg:gap-14">
          <ProductVisual product={product} className="min-h-[360px] rounded-3xl sm:min-h-[520px]" />

          <div className="flex flex-col justify-center py-2">
            <div className="flex items-center justify-between gap-4">
              <Badge variant="outline" className="border-[#86542f]/30 text-[#7d4f2b]">{product.category}</Badge>
              <span className="text-sm text-muted-foreground" aria-label={`${product.rating} out of 5 stars from ${product.reviewCount} reviews`}>
                ★ {product.rating} · {product.reviewCount} reviews
              </span>
            </div>
            <h1 className="mt-5 text-balance text-4xl font-semibold tracking-[-0.045em] text-[#173b36] sm:text-5xl">{product.name}</h1>
            <p className="mt-4 text-lg leading-8 text-muted-foreground">{product.description}</p>
            <p className="mt-6 text-2xl font-semibold">{formatMoney(product.priceCents)}</p>
            <p className="mt-2 text-sm text-[#467b67]">{product.stock > 10 ? 'In stock and ready to ship' : `Only ${product.stock} left in stock`}</p>

            <AddToCartButton slug={product.slug} className="mt-7 h-12 w-full rounded-xl text-base" />
            <Link href="/checkout" className={cn(buttonVariants({ variant: 'outline' }), 'mt-3 h-11 rounded-xl')}>
              Go to checkout
            </Link>

            <div className="mt-7 grid grid-cols-3 gap-2 text-center text-xs text-muted-foreground">
              {[[PackageCheck, 'Tracked delivery'], [RotateCcw, '30-day returns'], [ShieldCheck, '2-year cover']].map(([Icon, label]) => (
                <div key={String(label)} className="rounded-xl bg-muted/60 px-2 py-3">
                  <Icon className="mx-auto mb-2 size-4 text-primary" aria-hidden="true" />
                  {String(label)}
                </div>
              ))}
            </div>

            <Separator className="my-7" />
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h2 className="text-sm font-semibold">Useful details</h2>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  {product.features.map((feature) => (
                    <li key={feature} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-[#467b67]" aria-hidden="true" />{feature}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-sm font-semibold">Materials</h2>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  {product.materials.map((material) => <li key={material}>{material}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-border py-14 lg:py-20" aria-labelledby="related-heading">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#86542f]">GraphQL-powered recommendations</p>
          <h2 id="related-heading" className="mb-7 mt-1 text-2xl font-semibold tracking-[-0.035em]">More from {product.category}</h2>
          <RelatedProducts category={product.category} excludeSlug={product.slug} />
        </section>
      </div>
      <SiteFooter />
    </main>
  );
}
