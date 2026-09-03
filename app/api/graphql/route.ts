import { buildSchema, graphql } from 'graphql';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import { searchProducts } from '@/lib/commerce/catalogue';
import { getProductBySlug } from '@/lib/commerce/products';
import { PRODUCT_CATEGORIES, type ProductSort } from '@/lib/commerce/types';

export const runtime = 'nodejs';

const requestSchema = z.object({
  query: z.string().min(1).max(10_000),
  variables: z.record(z.string(), z.unknown()).optional(),
  operationName: z.string().max(120).optional(),
});

const schema = buildSchema(/* GraphQL */ `
  type Product {
    id: ID!
    slug: String!
    name: String!
    category: String!
    description: String!
    priceCents: Int!
    rating: Float!
    reviewCount: Int!
    stock: Int!
    color: String!
    materials: [String!]!
    features: [String!]!
  }

  type ProductConnection {
    items: [Product!]!
    page: Int!
    pageSize: Int!
    totalItems: Int!
    totalPages: Int!
  }

  type Query {
    products(
      query: String
      category: String
      sort: String
      page: Int
      pageSize: Int
    ): ProductConnection!
    product(slug: String!): Product
    categories: [String!]!
  }
`);

const rootValue = {
  products: (args: {
    query?: string;
    category?: string;
    sort?: ProductSort;
    page?: number;
    pageSize?: number;
  }) => searchProducts(args),
  product: ({ slug }: { slug: string }) => getProductBySlug(slug) ?? null,
  categories: () => PRODUCT_CATEGORIES,
};

export async function POST(request: Request) {
  let input: z.infer<typeof requestSchema>;

  try {
    input = requestSchema.parse(await request.json());
  } catch (error) {
    return NextResponse.json(
      {
        errors: [
          {
            message: 'Invalid GraphQL request payload.',
            extensions: {
              code: 'BAD_REQUEST',
              details: error instanceof z.ZodError ? error.issues : undefined,
            },
          },
        ],
      },
      { status: 400 },
    );
  }

  const result = await graphql({
    schema,
    source: input.query,
    rootValue,
    variableValues: input.variables,
    operationName: input.operationName,
  });

  return NextResponse.json(result, {
    status: result.errors?.length && !result.data ? 400 : 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export function GET() {
  return NextResponse.json(
    { message: 'Send GraphQL operations with POST.' },
    { status: 405, headers: { Allow: 'POST' } },
  );
}
