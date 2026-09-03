import type { ProductConnection, ProductSort } from '@/lib/commerce/types';

type GraphQLError = { message: string; extensions?: Record<string, unknown> };

type GraphQLResponse<TData> = {
  data?: TData;
  errors?: GraphQLError[];
};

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

  const body = (await response.json()) as GraphQLResponse<TData>;
  if (!response.ok || body.errors?.length || !body.data) {
    throw new CatalogueGraphQLError(
      body.errors?.[0]?.message ?? 'The catalogue service is unavailable.',
      body.errors ?? [],
    );
  }
  return body.data;
}

export function fetchRelatedProducts(
  category: string,
  options: { signal?: AbortSignal } = {},
) {
  return executeCatalogueQuery<
    { products: ProductConnection },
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
}
