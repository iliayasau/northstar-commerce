import { expect, test } from '@playwright/test';

test('keeps the product usable if the recommendations response is malformed', async ({
  page,
}) => {
  await page.route('**/api/graphql', (route) =>
    route.fulfill({
      json: {
        data: {
          products: {
            items: [
              { id: 'bad', slug: 'elm-cable-dock', name: { invalid: true } },
            ],
            page: 1,
            pageSize: 4,
            totalItems: 1,
            totalPages: 1,
          },
        },
      },
    }),
  );
  await page.goto('/products/aster-task-lamp');
  await expect(
    page.getByText('Recommendations are temporarily unavailable.', {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Aster Task Lamp' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Add to bag' }).click();
  await expect(
    page.getByRole('link', { name: /Open shopping bag, 1 item/ }),
  ).toBeVisible();
});

test('rejects contradictory recommendation identities without blocking the product', async ({
  page,
}) => {
  await page.route('**/api/graphql', async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    const [first, second] = body.data.products.items;
    second.slug = first.slug;
    await route.fulfill({ response, json: body });
  });

  await page.goto('/products/aster-task-lamp');
  await expect(
    page.getByText('Recommendations are temporarily unavailable.', {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Aster Task Lamp' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Add to bag' }).click();
  await expect(
    page.getByRole('link', { name: /Open shopping bag, 1 item/ }),
  ).toBeVisible();
});
