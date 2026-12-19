'use client';

import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  CircleCheckBig,
  LoaderCircle,
  LockKeyhole,
  Minus,
  Plus,
  Trash2,
  Truck,
} from 'lucide-react';

import { useCart } from './cart-provider';
import { ProductVisual } from './product-visual';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { Separator } from '@/components/ui/separator';
import { formatMoney } from '@/lib/commerce/money';
import { calculateTotals } from '@/lib/commerce/order';
import { products } from '@/lib/commerce/products';
import type { AddressInput } from '@/lib/commerce/types';
import {
  placeOrder,
  requestDeliveryQuote,
  type DeliveryOption,
} from '@/lib/integrations/commerce-rest-client';
import { cn } from '@/lib/utils';

const catalogue = new Map(products.map((product) => [product.slug, product]));

function Field({
  label,
  name,
  type = 'text',
  autoComplete,
  required = true,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}{required ? <span aria-hidden="true"> *</span> : null}</Label>
      <Input id={name} name={name} type={type} autoComplete={autoComplete} required={required} className="h-10" />
    </div>
  );
}

function formText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
}

export function CheckoutForm() {
  const { lines, updateQuantity, removeItem, clearCart } = useCart();
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState<'CA' | 'US'>('CA');
  const [deliveryOptions, setDeliveryOptions] = useState<DeliveryOption[]>([]);
  const [quotedFor, setQuotedFor] = useState('');
  const [deliveryId, setDeliveryId] = useState<DeliveryOption['id']>('standard');
  const [quotePending, setQuotePending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{ orderId: string; totalCents: number } | null>(null);
  const idempotencyKey = useRef<string | null>(null);
  const confirmationHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!confirmedOrder) return;
    confirmationHeadingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [confirmedOrder]);

  const detailedLines = useMemo(
    () =>
      lines.flatMap((line) => {
        const product = catalogue.get(line.slug);
        return product ? [{ ...line, product }] : [];
      }),
    [lines],
  );
  const subtotalCents = detailedLines.reduce(
    (total, line) => total + line.product.priceCents * line.quantity,
    0,
  );
  const quoteSignature = `${country}|${postalCode.trim().toUpperCase()}|${subtotalCents}`;
  const validOptions = quotedFor === quoteSignature ? deliveryOptions : [];
  const deliveryStatus = quotePending
    ? 'Checking delivery options.'
    : validOptions.length
      ? 'Delivery options are ready.'
      : quotedFor && quotedFor !== quoteSignature
        ? 'Delivery options changed. Request a new quote.'
        : '';
  const selectedDelivery = validOptions.find((option) => option.id === deliveryId);
  const estimatedTotals = selectedDelivery ? calculateTotals(subtotalCents, selectedDelivery.id, country) : null;

  async function getQuote() {
    setError('');
    if (postalCode.trim().length < 3) {
      setError('Enter a valid postal or ZIP code before requesting delivery options.');
      return;
    }

    setQuotePending(true);
    try {
      const quote = await requestDeliveryQuote({
        postalCode,
        country,
        subtotalCents,
      });
      setDeliveryOptions(quote.options);
      setQuotedFor(quoteSignature);
      setDeliveryId(quote.options[0]?.id ?? 'standard');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Delivery options are unavailable.');
    } finally {
      setQuotePending(false);
    }
  }

  async function submitOrder(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!selectedDelivery) {
      setError('Request and choose a delivery option before placing the order.');
      return;
    }

    const form = new FormData(event.currentTarget);
    const address: AddressInput = {
      firstName: formText(form, 'firstName'),
      lastName: formText(form, 'lastName'),
      email: formText(form, 'email'),
      line1: formText(form, 'line1'),
      line2: formText(form, 'line2'),
      city: formText(form, 'city'),
      region: formText(form, 'region'),
      postalCode: formText(form, 'postalCode'),
      country,
    };

    setSubmitting(true);
    try {
      const order = await placeOrder({
        address,
        deliveryOption: selectedDelivery.id,
        lines,
        idempotencyKey:
          (idempotencyKey.current ??= globalThis.crypto.randomUUID()),
      });
      setConfirmedOrder({ orderId: order.orderId, totalCents: order.totals.totalCents });
      clearCart();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The order could not be placed.');
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedOrder) {
    return (
      <section className="mx-auto max-w-2xl px-5 py-16 text-center lg:px-8 lg:py-24" aria-labelledby="confirmation-heading">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#d9ebe4] text-[#285d4d]">
          <CircleCheckBig className="size-8" aria-hidden="true" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#86542f]">Order confirmed</p>
        <h1 ref={confirmationHeadingRef} id="confirmation-heading" tabIndex={-1} className="mt-2 text-4xl font-semibold tracking-[-0.045em] text-[#173b36]">Thanks — your demo order is in.</h1>
        <p className="mt-4 text-muted-foreground">Reference <strong className="font-mono text-foreground">{confirmedOrder.orderId}</strong> · {formatMoney(confirmedOrder.totalCents)}</p>
        <Alert className="mt-7 text-left">
          <Check aria-hidden="true" />
          <AlertTitle>Portfolio-safe confirmation</AlertTitle>
          <AlertDescription>This demo validates the full order contract but does not charge a card, store personal details, or contact a fulfilment service.</AlertDescription>
        </Alert>
        <Link className={cn(buttonVariants(), 'mt-7')} href="/">Continue shopping</Link>
      </section>
    );
  }

  if (!detailedLines.length) {
    return (
      <section className="mx-auto max-w-2xl px-5 py-20 text-center lg:px-8" aria-labelledby="empty-bag-heading">
        <h1 id="empty-bag-heading" className="text-4xl font-semibold tracking-[-0.045em] text-[#173b36]">Your bag is ready for something useful.</h1>
        <p className="mt-4 text-muted-foreground">Add a product from the catalogue to exercise the complete checkout, address, delivery quote, and order flow.</p>
        <Link className={cn(buttonVariants(), 'mt-7')} href="/"><ArrowLeft aria-hidden="true" />Browse the catalogue</Link>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8 lg:py-12">
      <nav aria-label="Checkout progress" className="mb-8">
        <ol className="grid grid-cols-3 gap-2 text-xs sm:max-w-xl">
          {['Address', 'Delivery', 'Review'].map((step, index) => (
            <li key={step} className="flex items-center gap-2">
              <span className={`grid size-6 shrink-0 place-items-center rounded-full ${index === 0 || deliveryOptions.length ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>{index + 1}</span>
              <span className="hidden sm:inline">{step}</span>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#86542f]">Secure demo checkout</p>
        <h1 className="mt-1 text-4xl font-semibold tracking-[-0.045em] text-[#173b36]">Delivery and review</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">Address details are sent only to the local order API for validation and are not persisted.</p>
      </div>

      <form onSubmit={submitOrder} className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-6">
          <Card className="rounded-2xl">
            <CardHeader><CardTitle className="text-xl">1. Contact and address</CardTitle></CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <Field label="First name" name="firstName" autoComplete="given-name" />
              <Field label="Last name" name="lastName" autoComplete="family-name" />
              <div className="sm:col-span-2"><Field label="Email" name="email" type="email" autoComplete="email" /></div>
              <div className="sm:col-span-2"><Field label="Address line 1" name="line1" autoComplete="address-line1" /></div>
              <div className="sm:col-span-2"><Field label="Address line 2" name="line2" autoComplete="address-line2" required={false} /></div>
              <Field label="City" name="city" autoComplete="address-level2" />
              <Field label="Province / state" name="region" autoComplete="address-level1" />
              <div className="space-y-2">
                <Label htmlFor="country">Country *</Label>
                <NativeSelect id="country" name="country" className="w-full" value={country} onChange={(event) => { setCountry(event.target.value as 'CA' | 'US'); setDeliveryOptions([]); }}>
                  <NativeSelectOption value="CA">Canada</NativeSelectOption>
                  <NativeSelectOption value="US">United States</NativeSelectOption>
                </NativeSelect>
              </div>
              <div className="space-y-2">
                <Label htmlFor="postalCode">Postal / ZIP code *</Label>
                <Input id="postalCode" name="postalCode" autoComplete="postal-code" required className="h-10 uppercase" value={postalCode} onChange={(event) => { setPostalCode(event.target.value); setDeliveryOptions([]); }} />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader className="sm:grid-cols-[1fr_auto]">
              <div><CardTitle className="text-xl">2. Delivery</CardTitle><p className="mt-1 text-sm text-muted-foreground">Quotes come from the REST delivery adapter.</p></div>
              <Button type="button" variant="outline" onClick={getQuote} disabled={quotePending}>
                {quotePending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Truck aria-hidden="true" />}
                {quotePending ? 'Checking…' : 'Get options'}
              </Button>
            </CardHeader>
            <CardContent>
              <output className="sr-only">{deliveryStatus}</output>
              {validOptions.length ? (
                <fieldset className="space-y-3">
                  <legend className="sr-only">Choose a delivery option</legend>
                  {validOptions.map((option) => (
                    <label key={option.id} aria-label={`${option.label}, ${option.priceCents ? formatMoney(option.priceCents) : 'free'}, ${option.estimatedDays.min} to ${option.estimatedDays.max} business days`} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${deliveryId === option.id ? 'border-primary bg-[#eaf3ef]' : 'border-border hover:bg-muted/50'}`}>
                      <input type="radio" name="deliveryOption" value={option.id} checked={deliveryId === option.id} onChange={() => setDeliveryId(option.id)} className="mt-1 accent-[#153f3a]" />
                      <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-3 font-medium"><span>{option.label}</span><span>{option.priceCents ? formatMoney(option.priceCents) : 'Free'}</span></span><span className="mt-1 block text-sm text-muted-foreground">{option.estimatedDays.min}–{option.estimatedDays.max} business days{option.carbonNeutral ? ' · Carbon-neutral service' : ''}</span></span>
                    </label>
                  ))}
                </fieldset>
              ) : (
                <p className="rounded-xl border border-dashed border-border bg-muted/30 p-5 text-sm text-muted-foreground">Enter your postal or ZIP code, then request the available delivery services.</p>
              )}
            </CardContent>
          </Card>

          {error ? (
            <Alert variant="destructive" aria-live="assertive"><AlertTitle>We need one more thing</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>
          ) : null}
        </div>

        <Card className="sticky top-28 rounded-2xl">
          <CardHeader><CardTitle className="text-xl">3. Review order</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {detailedLines.map((line) => (
              <div key={line.slug} className="grid grid-cols-[72px_1fr_auto] gap-3">
                <ProductVisual product={line.product} className="aspect-square rounded-lg" />
                <div className="min-w-0"><Link href={`/products/${line.slug}`} className="font-medium hover:underline">{line.product.name}</Link><p className="mt-1 text-sm text-muted-foreground">{formatMoney(line.product.priceCents)}</p><div className="mt-2 inline-flex items-center rounded-lg border border-border"><Button type="button" variant="ghost" size="icon-xs" aria-label={`Decrease ${line.product.name} quantity`} onClick={() => updateQuantity(line.slug, line.quantity - 1)}><Minus aria-hidden="true" /></Button><span className="min-w-7 text-center text-xs" aria-label={`Quantity ${line.quantity}`}>{line.quantity}</span><Button type="button" variant="ghost" size="icon-xs" aria-label={`Increase ${line.product.name} quantity`} onClick={() => updateQuantity(line.slug, line.quantity + 1)}><Plus aria-hidden="true" /></Button></div></div>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${line.product.name}`} onClick={() => removeItem(line.slug)}><Trash2 aria-hidden="true" /></Button>
              </div>
            ))}
            <Separator />
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{formatMoney(subtotalCents)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd>{selectedDelivery ? (selectedDelivery.priceCents ? formatMoney(selectedDelivery.priceCents) : 'Free') : 'Calculated next'}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Illustrative tax</dt><dd>{estimatedTotals ? formatMoney(estimatedTotals.taxCents) : 'Choose delivery'}</dd></div>
            </dl>
            <Separator />
            <div className="flex justify-between text-lg font-semibold"><span>Demo total (USD)</span><span>{estimatedTotals ? formatMoney(estimatedTotals.totalCents) : '—'}</span></div>
            <Button type="submit" className="h-12 w-full rounded-xl text-base" disabled={submitting || !selectedDelivery}>
              {submitting ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}
              {submitting ? 'Placing order…' : 'Place demo order'}
            </Button>
            <p className="text-center text-xs leading-5 text-muted-foreground">No payment is collected. Server-calculated prices, stock checks, validation, and idempotency are still exercised.</p>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
