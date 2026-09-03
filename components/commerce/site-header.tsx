'use client';

import Link from 'next/link';
import { Leaf, Search, ShoppingBag } from 'lucide-react';

import { useCart } from './cart-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function SiteHeader({ defaultQuery = '' }: { defaultQuery?: string }) {
  const { itemCount } = useCart();

  return (
    <>
      <div className="bg-[#153f3a] px-5 py-2.5 text-center text-xs font-medium tracking-wide text-[#eff8f4]">
        Free tracked delivery over $75 · 30-day returns
      </div>
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-5 px-5 py-4 lg:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label="Northstar Supply home"
          >
            <span className="grid size-9 place-items-center rounded-[11px] bg-primary text-primary-foreground">
              <Leaf className="size-4" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-[-0.03em]">
              Northstar <span className="text-muted-foreground">Supply</span>
            </span>
          </Link>

          <form
            action="/"
            method="get"
            className="relative hidden min-w-0 flex-1 md:block"
          >
            <label className="sr-only" htmlFor="site-search">
              Search the product catalogue
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="site-search"
              name="q"
              type="search"
              defaultValue={defaultQuery}
              placeholder="Search products, categories or materials"
              className="h-11 rounded-xl border-transparent bg-muted/80 pl-10 pr-4 focus-visible:border-ring"
            />
          </form>

          <Button
            variant="outline"
            size="lg"
            className="ml-auto h-11 rounded-xl px-3.5"
            nativeButton={false}
            render={
              <Link
                href="/checkout"
                aria-label={`Open shopping bag, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
              />
            }
          >
            <ShoppingBag aria-hidden="true" />
            <span className="hidden sm:inline">Bag</span>
            <span className="grid size-5 place-items-center rounded-full bg-primary text-[11px] text-primary-foreground">
              {itemCount}
            </span>
          </Button>
        </div>

        <form action="/" method="get" className="px-5 pb-4 md:hidden">
          <label className="sr-only" htmlFor="mobile-site-search">
            Search the product catalogue
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="mobile-site-search"
              name="q"
              type="search"
              defaultValue={defaultQuery}
              placeholder="Search the catalogue"
              className="h-10 rounded-xl bg-muted/70 pl-10"
            />
          </div>
        </form>
      </header>
    </>
  );
}
