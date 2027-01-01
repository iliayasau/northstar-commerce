import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST as graphqlPost } from '@/app/api/graphql/route';
import {
  fetchRelatedProducts,
  CatalogueGraphQLError,
} from '@/lib/integrations/catalogue-graphql-client';

afterEach(() => vi.unstubAllGlobals());

describe('related product response handling', () => {
  it('accepts the real GraphQL route response', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation((_url, options) =>
          graphqlPost(new Request('http://localhost/api/graphql', options)),
        ),
    );
    const result = await fetchRelatedProducts('Workplace');
    expect(result.products.items.length).toBeGreaterThan(0);
    expect(
      result.products.items.every(
        (product) => product.category === 'Workplace',
      ),
    ).toBe(true);
    expect(result.products.items[0]).toHaveProperty('name');
  });

  it('rejects malformed product cards before rendering', async () => {
    const data = {
      products: {
        items: [{ id: 'bad', slug: 'elm-cable-dock', name: { invalid: true } }],
        page: 1,
        pageSize: 4,
        totalItems: 1,
        totalPages: 1,
      },
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ data })));
    await expect(fetchRelatedProducts('Workplace')).rejects.toBeInstanceOf(
      CatalogueGraphQLError,
    );
  });

  it.each(['duplicate slug', 'duplicate id', 'unrelated category'] as const)(
    'rejects a structurally valid response with %s',
    async (defect) => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockImplementation(async (_url, options) => {
          const response = await graphqlPost(
            new Request('http://localhost/api/graphql', options),
          );
          const body = (await response.json()) as {
            data: {
              products: {
                items: Array<{ id: string; slug: string; category: string }>;
              };
            };
          };
          const [first, second] = body.data.products.items;
          expect(first).toBeDefined();
          expect(second).toBeDefined();
          switch (defect) {
            case 'duplicate slug':
              second.slug = first.slug;
              break;
            case 'duplicate id':
              second.id = first.id;
              break;
            case 'unrelated category':
              second.category = 'Audio';
              break;
          }
          return Response.json(body);
        }),
      );
      await expect(fetchRelatedProducts('Workplace')).rejects.toBeInstanceOf(
        CatalogueGraphQLError,
      );
    },
  );

  it('reports a stable error for a null response envelope', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(null)));
    await expect(fetchRelatedProducts('Workplace')).rejects.toBeInstanceOf(
      CatalogueGraphQLError,
    );
  });

  it('keeps useful GraphQL errors from the service', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          Response.json(
            { errors: [{ message: 'Catalogue is busy.' }] },
            { status: 503 },
          ),
        ),
    );
    await expect(fetchRelatedProducts('Workplace')).rejects.toThrow(
      'Catalogue is busy.',
    );
  });
});
