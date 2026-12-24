import { expect, test } from '@playwright/test';

test('restores stale cart lines within current stock and submits clean order data', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem(
      'northstar-cart-v1',
      JSON.stringify([
        { slug: 'orbit-anc-headphones', quantity: 4, priceCents: 1 },
        { slug: 'orbit-anc-headphones', quantity: 5 },
        { slug: 'removed-product', quantity: 1 },
        { slug: 'aster-task-lamp', quantity: -1 },
      ]),
    );
  });
  await page.goto('/checkout');
  await expect(
    page.getByRole('link', { name: 'Orbit ANC Headphones', exact: true }),
  ).toHaveCount(1);
  await expect(page.getByLabel('Quantity 7')).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem('northstar-cart-v1') ?? 'null'),
      ),
    )
    .toEqual([{ slug: 'orbit-anc-headphones', quantity: 7 }]);

  await page.getByLabel('First name').fill('Alex');
  await page.getByLabel('Last name').fill('Morgan');
  await page.getByLabel('Email').fill('alex@example.com');
  await page.getByLabel('Address line 1').fill('100 King Street');
  await page.getByLabel('City').fill('Toronto');
  await page.getByLabel('Province / state').fill('ON');
  await page.getByLabel('Postal / ZIP code').fill('M5V 2T6');
  await page.getByRole('button', { name: 'Get options' }).click();
  await expect(
    page.getByRole('radio', { name: /Tracked standard/ }),
  ).toBeChecked();
  const [receipt] = await Promise.all([
    page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/api/orders',
    ),
    page.getByRole('button', { name: 'Place demo order' }).click(),
  ]);
  expect(receipt.request().postDataJSON().lines).toEqual([
    { slug: 'orbit-anc-headphones', quantity: 7 },
  ]);
  expect(receipt.status()).toBe(201);
  expect(await receipt.json()).toMatchObject({
    totals: { subtotalCents: 153300, deliveryCents: 0 },
  });
  await expect(
    page.getByRole('heading', { name: 'Thanks — your demo order is in.' }),
  ).toBeVisible();
});
