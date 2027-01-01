import { z } from 'zod';
import { PRODUCT_CATEGORIES, type ProductSort } from '@/lib/commerce/types';

type GraphQLError = { message: string; extensions?: Record<string, unknown> };

const envelopeSchema = z.object({
  data: z.unknown().optional(),
  errors: z
    .array(
      z.object({
        message: z.string().min(1),
        extensions: z.record(z.string(), z.unknown()).optional(),
      }),
    )
    .optional(),
});

const relatedProductsSchema = z.object({
  products: z.object({
    items: z.array(
      z.object({
        id: z.string(),
        slug: z.string().min(1),
        name: z.string(),
        category: z.enum(PRODUCT_CATEGORIES),
        description: z.string(),
        priceCents: z.number().int().nonnegative(),
        rating: z.number().min(0).max(5),
        reviewCount: z.number().int().nonnegative(),
        stock: z.number().int().nonnegative(),
        color: z.string(),
        materials: z.array(z.string()),
        features: z.array(z.string()),
      }),
    ),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    totalItems: z.number().int().nonnegative(),
    totalPages: z.number().int().positive(),
  }),
});

export type RelatedProduct = z.infer<
  typeof relatedProductsSchema
>['products']['items'][number];

const unavailableMessage = 'The catalogue service is unavailable.';

export class CatalogueGraphQLError extends Error {
  constructor(
    message: string,
    readonly errors: GraphQLError[],
  ) {
    super(message);
    this.name = 'CatalogueGraphQLError';
  }
}

export async function executeCatalogueQuery<TData, TVariables extends object>(
  query: string,
  variables: TVariables,
  options: { signal?: AbortSignal; endpoint?: string } = {},
) {
  const response = await fetch(options.endpoint ?? '/api/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
    signal: options.signal,
  });

  const parsed = envelopeSchema.safeParse(
    await response.json().catch(() => null),
  );
  if (!parsed.success) {
    throw new CatalogueGraphQLError(unavailableMessage, []);
  }
  const body = parsed.data;
  if (!response.ok || body.errors?.length || !body.data) {
    throw new CatalogueGraphQLError(
      body.errors?.[0]?.message ?? unavailableMessage,
      body.errors ?? [],
    );
  }
  return body.data as TData;
}

export async function fetchRelatedProducts(
  category: string,
  options: { signal?: AbortSignal } = {},
) {
  const result = await executeCatalogueQuery<
    unknown,
    { category: string; sort: ProductSort; pageSize: number }
  >(
    `
      query RelatedProducts($category: String!, $sort: String!, $pageSize: Int!) {
        products(category: $category, sort: $sort, pageSize: $pageSize) {
          items {
            id
            slug
            name
            category
            description
            priceCents
            rating
            reviewCount
            stock
            color
            materials
            features
          }
          page
          pageSize
          totalItems
          totalPages
        }
      }
    `,
    { category, sort: 'rating', pageSize: 4 },
    options,
  );
  const parsed = relatedProductsSchema.safeParse(result);
  if (!parsed.success) {
    throw new CatalogueGraphQLError(unavailableMessage, []);
  }
  const { items } = parsed.data.products;
  const requestedCategory = category.trim().toLocaleLowerCase();
  if (
    new Set(items.map((item) => item.id)).size !== items.length ||
    new Set(items.map((item) => item.slug)).size !== items.length ||
    (requestedCategory &&
      items.some(
        (item) => item.category.toLocaleLowerCase() !== requestedCategory,
      ))
  ) {
    throw new CatalogueGraphQLError(unavailableMessage, []);
  }
  return parsed.data;
}
