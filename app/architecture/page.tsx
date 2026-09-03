import type { Metadata } from 'next';
import Image from 'next/image';
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  Database,
  FlaskConical,
  GitBranch,
  Network,
  ServerCog,
  ShieldCheck,
} from 'lucide-react';

import { SiteFooter } from '@/components/commerce/site-footer';
import { SiteHeader } from '@/components/commerce/site-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Engineering notes',
  description: 'Architecture and scope decisions behind the Northstar Supply portfolio application.',
};

const decisions = [
  {
    icon: ServerCog,
    title: 'Server-first catalogue',
    body: 'The App Router page reads URL state and queries a pure domain service during server rendering. Search results remain shareable and require little client JavaScript.',
  },
  {
    icon: Network,
    title: 'GraphQL at the boundary',
    body: 'A typed GraphQL endpoint exposes catalogue queries for external consumers. Related products use the same public contract from the browser.',
  },
  {
    icon: ShieldCheck,
    title: 'REST for commands',
    body: 'Delivery quotes and order placement are explicit REST commands with Zod validation, trusted server pricing, stock checks, and idempotent identifiers.',
  },
  {
    icon: FlaskConical,
    title: 'Tests by risk',
    body: 'Unit tests cover filtering, pagination, and validation. API contract tests exercise GraphQL and REST. Playwright checks the critical flow and accessibility.',
  },
];

export default function ArchitecturePage() {
  return (
    <main className="min-h-screen bg-background">
      <SiteHeader />

      <section className="border-b border-border bg-[#f6f2e9]">
        <div className="mx-auto grid max-w-7xl gap-9 px-5 py-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:px-8 lg:py-16">
          <div>
            <Badge variant="outline" className="border-[#86542f]/30 bg-white/65 text-[#7d4f2b]">Behind the build</Badge>
            <h1 className="mt-5 text-balance text-4xl font-semibold tracking-[-0.045em] text-[#173b36] sm:text-5xl">A commerce case study designed to be discussed honestly.</h1>
            <p className="mt-5 text-pretty text-base leading-7 text-[#53665f]">Northstar Supply is a fictional portfolio product. It demonstrates production-minded patterns without claiming corporate scale, proprietary systems, or real customer traffic.</p>
          </div>
          <Image src="/og.png" alt="Northstar Supply task lamp, headphones, tote, and desk organiser" width={1536} height={1024} priority className="aspect-[3/2] w-full rounded-3xl object-cover shadow-[0_24px_70px_rgb(17_47_42/14%)]" />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16" aria-labelledby="boundaries-heading">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#86542f]">System boundaries</p>
        <h2 id="boundaries-heading" className="mt-1 text-3xl font-semibold tracking-[-0.04em]">One domain model, three delivery paths</h2>
        <div className="mt-8 grid gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:items-stretch">
          {[
            [Boxes, 'App Router UI', 'Server-rendered catalogue and client cart'],
            [Database, 'Commerce domain', 'Products, search, pricing, validation'],
            [GitBranch, 'Integration layer', 'GraphQL queries and REST commands'],
          ].map(([Icon, title, body], index) => (
            <div key={String(title)} className="contents">
              <Card className="rounded-2xl">
                <CardHeader><Icon className="size-5 text-primary" aria-hidden="true" /><CardTitle>{String(title)}</CardTitle></CardHeader>
                <CardContent className="text-sm leading-6 text-muted-foreground">{String(body)}</CardContent>
              </Card>
              {index < 2 ? <ArrowRight className="mx-auto hidden size-5 self-center text-muted-foreground lg:block" aria-hidden="true" /> : null}
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-muted/35">
        <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16">
          <div className="grid gap-5 md:grid-cols-2">
            {decisions.map(({ icon: Icon, title, body }) => (
              <Card key={title} className="rounded-2xl bg-card">
                <CardHeader><span className="grid size-10 place-items-center rounded-xl bg-[#e1eee9] text-[#285d4d]"><Icon className="size-5" aria-hidden="true" /></span><CardTitle className="text-lg">{title}</CardTitle></CardHeader>
                <CardContent className="leading-6 text-muted-foreground">{body}</CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-12 lg:grid-cols-2 lg:px-8 lg:py-16">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#86542f]">Deliberate scope</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-[-0.04em]">What this project proves</h2>
          <ul className="mt-6 space-y-3 text-sm leading-6 text-muted-foreground">
            {['Accessible product discovery with URL-driven search, filters, sorting, and pagination.', 'A stateful cart and address-to-delivery-to-confirmation checkout path.', 'Server-side GraphQL and REST handlers with validation and trusted calculations.', 'Automated quality gates, container packaging, and a deployable CI workflow.'].map((item) => (
              <li key={item} className="flex gap-3"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#467b67]" aria-hidden="true" />{item}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#86542f]">Honest limitations</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-[-0.04em]">What a real launch would add</h2>
          <ul className="mt-6 space-y-3 text-sm leading-6 text-muted-foreground">
            {['Durable order storage and an outbox for fulfilment events.', 'Real inventory, tax, payment, identity, and fraud integrations.', 'Rate limiting, observability, privacy controls, and service-level objectives.', 'Performance and accessibility testing against production traffic and devices.'].map((item) => (
              <li key={item} className="flex gap-3"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#86542f]" aria-hidden="true" />{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
