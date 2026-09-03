'use client';

import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { getProductBySlug } from '@/lib/commerce/products';
import { useCart } from './cart-provider';

type ModelContext = {
  registerTool(tool: {
    name: string;
    description: string;
    inputSchema: object;
    annotations: { readOnlyHint: boolean; untrustedContentHint: boolean };
    execute(input: unknown): unknown;
  }, options: { signal: AbortSignal }): void | Promise<void>;
};

/** Optional progressive enhancement; no polyfill or support assumption. */
export function CartTools() {
  const { lines, addItem } = useCart();
  const snapshot = useRef(lines);
  useEffect(() => { snapshot.current = lines; }, [lines]);
  useEffect(() => {
    const context = (document as Document & { modelContext?: ModelContext }).modelContext;
    if (!context?.registerTool) return;
    const lifecycle = new AbortController();
    const tools = [
      {
        name: 'read_shopping_bag',
        description: 'Read the current device-local shopping bag. Does not place an order.',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true, untrustedContentHint: false },
        execute() { return { lines: snapshot.current }; },
      },
      {
        name: 'add_product_to_bag',
        description: 'Add one catalogue product to the visible device-local bag. Does not check out or place an order.',
        inputSchema: { type: 'object', properties: { slug: { type: 'string' } }, required: ['slug'], additionalProperties: false },
        annotations: { readOnlyHint: false, untrustedContentHint: false },
        execute(input: unknown) {
          if (!input || typeof input !== 'object' || !('slug' in input) || typeof input.slug !== 'string' || Object.keys(input).length !== 1) throw new Error('A product slug is required.');
          const product = getProductBySlug(input.slug);
          if (!product) throw new Error('Unknown product.');
          const quantity = snapshot.current.find((line) => line.slug === product.slug)?.quantity ?? 0;
          if (quantity >= Math.min(10, product.stock)) throw new Error('Bag quantity limit reached.');
          flushSync(() => addItem(product.slug));
          return { addedSlug: product.slug, lines: snapshot.current };
        },
      },
    ];
    for (const tool of tools) {
      try {
        void Promise.resolve(context.registerTool(tool, { signal: lifecycle.signal })).catch(() => {});
      } catch { /* An unsupported registry never blocks checkout. */ }
    }
    return () => lifecycle.abort();
  }, [addItem]);
  return null;
}
