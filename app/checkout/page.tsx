import type { Metadata } from 'next';

import { CheckoutForm } from '@/components/commerce/checkout-form';
import { SiteFooter } from '@/components/commerce/site-footer';
import { SiteHeader } from '@/components/commerce/site-header';

export const metadata: Metadata = {
  title: 'Checkout',
  description: 'Review a Northstar Supply demo order and choose delivery.',
};

export default function CheckoutPage() {
  return (
    <main className="min-h-screen bg-background">
      <SiteHeader />
      <CheckoutForm />
      <SiteFooter />
    </main>
  );
}
