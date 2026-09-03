import Link from 'next/link';
import { Code2, Leaf } from 'lucide-react';

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-[#153f3a] text-[#eff8f4]">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-[1fr_auto] sm:items-end lg:px-8">
        <div>
          <div className="flex items-center gap-2.5 font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-white/10">
              <Leaf className="size-4" aria-hidden="true" />
            </span>
            Northstar Supply
          </div>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#c7d8d2]">
            A fictional portfolio storefront built from original code and
            realistic demo data. No employer systems or customer data are used.
          </p>
        </div>
        <nav aria-label="Project links" className="flex flex-wrap gap-5 text-sm">
          <Link className="hover:underline" href="/architecture">
            Engineering notes
          </Link>
          <a
            className="inline-flex items-center gap-1.5 hover:underline"
            href="https://github.com/iliayasau/northstar-commerce"
          >
            <Code2 className="size-4" aria-hidden="true" />
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
