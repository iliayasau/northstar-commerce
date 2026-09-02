import {
  ArrowRight,
  BadgeCheck,
  Box,
  Headphones,
  LampDesk,
  Leaf,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const products = [
  { name: 'Aster Task Lamp', category: 'Lighting', price: '$148', rating: '4.9', reviews: 126, stock: 'Ready to ship', accent: 'from-[#d4efe7] to-[#9bcabb]', icon: LampDesk },
  { name: 'Orbit ANC Headphones', category: 'Audio', price: '$219', rating: '4.8', reviews: 84, stock: 'Only 7 left', accent: 'from-[#e8dfcf] to-[#c9a978]', icon: Headphones },
  { name: 'Foldaway Market Tote', category: 'Carry', price: '$42', rating: '4.7', reviews: 203, stock: 'Ready to ship', accent: 'from-[#dce5ef] to-[#95acc5]', icon: ShoppingBag },
];

const categories = [['Workplace', 28], ['Audio', 16], ['Carry', 19], ['Home', 24]] as const;

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <a href="#catalogue" className="sr-only rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50">
        Skip to catalogue
      </a>

      <div className="bg-[#153f3a] px-5 py-2.5 text-center text-xs font-medium tracking-wide text-[#eff8f4]">
        Free tracked delivery over $75 · 30-day returns
      </div>

      <header className="border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-5 px-5 py-4 lg:px-8">
          <a href="/" className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50" aria-label="Northstar Supply home">
            <span className="grid size-9 place-items-center rounded-[11px] bg-primary text-primary-foreground">
              <Leaf className="size-4" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-[-0.03em]">Northstar <span className="text-muted-foreground">Supply</span></span>
          </a>

          <form role="search" className="relative hidden min-w-0 flex-1 md:block">
            <label className="sr-only" htmlFor="site-search">Search the product catalogue</label>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="site-search" name="q" type="search" placeholder="Search products, categories or materials" className="h-11 rounded-xl border-transparent bg-muted/80 pl-10 pr-4 focus-visible:border-ring" />
          </form>

          <Button variant="outline" size="lg" className="ml-auto h-11 rounded-xl px-3.5" aria-label="Open shopping bag, 2 items">
            <ShoppingBag aria-hidden="true" /><span className="hidden sm:inline">Bag</span>
            <span className="grid size-5 place-items-center rounded-full bg-primary text-[11px] text-primary-foreground">2</span>
          </Button>
        </div>
      </header>

      <section className="border-b border-border/70 bg-[#f6f2e9]">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-10 lg:grid-cols-[1fr_auto] lg:items-end lg:px-8 lg:py-14">
          <div>
            <Badge variant="outline" className="mb-4 border-[#9c6b43]/30 bg-white/60 text-[#7d4f2b]">Spring edit · 87 useful things</Badge>
            <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-[-0.045em] text-[#173b36] sm:text-5xl">Good tools for thoughtful everyday work.</h1>
            <p className="mt-4 max-w-2xl text-pretty text-base leading-7 text-[#53665f]">A focused catalogue of durable desk, travel, and home essentials, selected for repairability and long-term use.</p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs text-[#53665f] sm:gap-3">
            {[[ShieldCheck, '2-year cover'], [Box, 'Low-waste pack'], [BadgeCheck, 'Verified makers']].map(([Icon, label]) => (
              <div key={String(label)} className="rounded-xl border border-[#173b36]/10 bg-white/65 px-3 py-3">
                <Icon className="mx-auto mb-1.5 size-4 text-[#9c6b43]" aria-hidden="true" /><span>{String(label)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="catalogue" aria-labelledby="catalogue-heading" className="mx-auto max-w-7xl px-5 py-9 lg:px-8 lg:py-12">
        <div className="mb-7 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#9c6b43]">Curated catalogue</p>
            <h2 id="catalogue-heading" className="text-2xl font-semibold tracking-[-0.035em]">Made to earn its place</h2>
            <p className="mt-2 text-sm text-muted-foreground">Showing 1–3 of 87 products</p>
          </div>
          <Button variant="outline" size="lg" className="h-10 rounded-xl"><SlidersHorizontal aria-hidden="true" />Sort: Featured</Button>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[210px_minmax(0,1fr)]">
          <aside aria-label="Catalogue filters" className="hidden lg:block">
            <h3 className="text-sm font-semibold">Category</h3>
            <ul className="mt-3 space-y-1">
              {categories.map(([category, count], index) => (
                <li key={category}>
                  <a href={`?category=${category.toLowerCase()}`} className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${index === 0 ? 'bg-muted font-medium' : 'text-muted-foreground'}`}>
                    <span>{category}</span><span className="font-mono text-xs">{count}</span>
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-7 border-t border-border pt-6"><p className="text-xs leading-5 text-muted-foreground">Filters are reflected in the URL so results stay shareable and browser navigation works as expected.</p></div>
          </aside>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => {
              const ProductIcon = product.icon;
              return (
                <Card key={product.name} className="gap-0 rounded-2xl bg-card shadow-[0_18px_45px_rgb(17_47_42/6%)] ring-border transition-transform duration-200 hover:-translate-y-1">
                  <div className={`relative mx-3 mt-3 grid aspect-[4/3] place-items-center overflow-hidden rounded-xl bg-gradient-to-br ${product.accent}`} aria-hidden="true">
                    <div className="absolute inset-4 rounded-[50%] border border-white/45" /><ProductIcon className="size-20 stroke-[1.1] text-[#173b36]/75" />
                  </div>
                  <CardHeader className="gap-2 px-4 pb-2 pt-4">
                    <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground"><span>{product.category}</span><span aria-label={`${product.rating} out of 5 stars`}>★ {product.rating} <span className="text-muted-foreground/70">({product.reviews})</span></span></div>
                    <CardTitle className="text-lg tracking-[-0.025em]">{product.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between px-4 pb-4"><span className="text-base font-semibold">{product.price}</span><span className="text-xs text-[#467b67]">{product.stock}</span></CardContent>
                  <CardFooter className="border-t border-border/80 bg-muted/45 p-3"><Button className="h-9 w-full justify-between rounded-lg px-3.5">View details<ArrowRight aria-hidden="true" /></Button></CardFooter>
                </Card>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
