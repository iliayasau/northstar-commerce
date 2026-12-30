import Link from 'next/link';
import {
  BadgeCheck,
  Box,
  SearchX,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';

import { ProductCard } from '@/components/commerce/product-card';
import { SiteFooter } from '@/components/commerce/site-footer';
import { SiteHeader } from '@/components/commerce/site-header';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { searchProducts } from '@/lib/commerce/catalogue';
import { PRODUCT_CATEGORIES, type ProductSort } from '@/lib/commerce/types';
import { cn } from '@/lib/utils';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function pageHref(
  page: number,
  query: string,
  category: string,
  sort: string,
) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (category) params.set('category', category);
  if (sort && sort !== 'featured') params.set('sort', sort);
  if (page > 1) params.set('page', String(page));
  const suffix = params.toString();
  return suffix ? `/?${suffix}#catalogue` : '/#catalogue';
}

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = first(params.q)?.trim() ?? '';
  const rawCategory = first(params.category)?.trim() ?? '';
  const category = PRODUCT_CATEGORIES.find((item) => item.toLowerCase() === rawCategory.toLowerCase()) ?? rawCategory;
  const sort = (first(params.sort) ?? 'featured') as ProductSort;
  const page = Number.parseInt(first(params.page) ?? '1', 10) || 1;
  const result = searchProducts({ query, category, sort, page, pageSize: 6 });
  const matchingTotal = category ? searchProducts({ query }).totalItems : result.totalItems;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <a
        href="#catalogue"
        className="sr-only rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
      >
        Skip to catalogue
      </a>

      <SiteHeader defaultQuery={query} />

      <section className="border-b border-border/70 bg-[#f6f2e9]">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-6 lg:grid-cols-[1fr_auto] lg:items-end lg:px-8 lg:py-7">
          <div>
            <Badge
              variant="outline"
              className="mb-2 border-[#86542f]/30 bg-white/60 text-[#7d4f2b]"
            >
              Spring edit · 15 useful things
            </Badge>
            <h1 className="max-w-3xl text-balance text-3xl font-semibold tracking-[-0.045em] text-[#173b36] sm:text-4xl">
              Good tools for thoughtful everyday work.
            </h1>
            <p className="mt-4 max-w-2xl text-pretty text-base leading-7 text-[#53665f]">
              A focused catalogue of durable desk, travel, and home essentials,
              selected for repairability and long-term use.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs text-[#53665f] sm:gap-3">
            {[
              [ShieldCheck, '2-year cover'],
              [Box, 'Low-waste pack'],
              [BadgeCheck, 'Verified makers'],
            ].map(([Icon, label]) => (
              <div
                key={String(label)}
                className="rounded-xl border border-[#173b36]/10 bg-white/65 px-3 py-3"
              >
                <Icon className="mx-auto mb-1.5 size-4 text-[#86542f]" aria-hidden="true" />
                <span>{String(label)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="catalogue"
        aria-labelledby="catalogue-heading"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 py-9 lg:px-8 lg:py-12"
      >
        <div className="mb-7 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#86542f]">
              Curated catalogue
            </p>
            <h2 id="catalogue-heading" className="text-2xl font-semibold tracking-[-0.035em]">
              {query ? `Results for “${query}”` : 'Made to earn its place'}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
              {result.totalItems === 0
                ? 'No matching products'
                : `Showing ${(result.page - 1) * result.pageSize + 1}–${Math.min(
                    result.page * result.pageSize,
                    result.totalItems,
                  )} of ${result.totalItems} products`}
            </p>
          </div>

          <form action="/" method="get" className="flex items-center gap-2">
            {query ? <input type="hidden" name="q" value={query} /> : null}
            {category ? <input type="hidden" name="category" value={category} /> : null}
            <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />
            <label className="sr-only" htmlFor="sort">Sort products</label>
            <NativeSelect className="w-44" id="sort" name="sort" defaultValue={sort}>
              <NativeSelectOption value="featured">Featured</NativeSelectOption>
              <NativeSelectOption value="price-asc">Price: low to high</NativeSelectOption>
              <NativeSelectOption value="price-desc">Price: high to low</NativeSelectOption>
              <NativeSelectOption value="rating">Customer rating</NativeSelectOption>
            </NativeSelect>
            <Button variant="outline" type="submit">Apply</Button>
          </form>
        </div>

        <div className="mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden" aria-label="Filter by category">
          <Link aria-current={!category ? 'page' : undefined} className={buttonVariants({ variant: !category ? 'default' : 'outline', size: 'sm' })} href={pageHref(1, query, '', sort)}>All</Link>
          {PRODUCT_CATEGORIES.map((item) => (
            <Link key={item} aria-current={category === item ? 'page' : undefined} className={buttonVariants({ variant: category === item ? 'default' : 'outline', size: 'sm' })} href={pageHref(1, query, item, sort)}>
              {item}
            </Link>
          ))}
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[210px_minmax(0,1fr)]">
          <aside aria-label="Catalogue filters" className="hidden lg:block">
            <h3 className="text-sm font-semibold">Category</h3>
            <ul className="mt-3 space-y-1">
              <li>
                <Link aria-current={!category ? 'page' : undefined} href={pageHref(1, query, '', sort)} className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${!category ? 'bg-muted font-medium' : 'text-muted-foreground'}`}>
                  <span>All products</span><span className="font-mono text-xs">{matchingTotal}</span>
                </Link>
              </li>
              {PRODUCT_CATEGORIES.map((item) => {
                const count = searchProducts({ query, category: item }).totalItems;
                return (
                  <li key={item}>
                    <Link aria-current={category === item ? 'page' : undefined} href={pageHref(1, query, item, sort)} className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${category === item ? 'bg-muted font-medium' : 'text-muted-foreground'}`}>
                      <span>{item}</span><span className="font-mono text-xs">{count}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-7 border-t border-border pt-6">
              <p className="text-xs leading-5 text-muted-foreground">
                Filters, sorting, and pagination are URL-driven so results stay
                shareable and browser navigation works as expected.
              </p>
            </div>
          </aside>

          <div>
            {result.items.length ? (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {result.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-muted/35 px-6 py-16 text-center">
                <SearchX className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
                <h3 className="mt-4 text-lg font-semibold">Nothing matched that search</h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  Try a broader term, remove the category filter, or browse all products.
                </p>
                <Link className={cn(buttonVariants(), 'mt-5')} href="/#catalogue">Clear filters</Link>
              </div>
            )}

            {result.totalPages > 1 ? (
              <Pagination className="mt-9">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious href={pageHref(Math.max(result.page - 1, 1), query, category, sort)} aria-disabled={result.page === 1} className={result.page === 1 ? 'pointer-events-none opacity-50' : ''} />
                  </PaginationItem>
                  {Array.from({ length: result.totalPages }, (_, index) => index + 1).map((pageNumber) => (
                    <PaginationItem key={pageNumber}>
                      <PaginationLink href={pageHref(pageNumber, query, category, sort)} isActive={pageNumber === result.page}>
                        {pageNumber}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext href={pageHref(Math.min(result.page + 1, result.totalPages), query, category, sort)} aria-disabled={result.page === result.totalPages} className={result.page === result.totalPages ? 'pointer-events-none opacity-50' : ''} />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            ) : null}
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
