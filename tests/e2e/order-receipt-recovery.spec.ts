import { expect, test } from '@playwright/test';

test('keeps the bag after contradictory receipt totals and retries the same order', async ({
  page,
}) => {
  let originalOrderId = '';
  let originalKey = '';
  await page.route(
    '**/api/orders',
    async (route) => {
      const response = await route.fetch();
      const receipt = await response.json();
      originalOrderId = receipt.orderId;
      originalKey = route.request().headers()['idempotency-key'];
      await route.fulfill({
        response,
        json: { ...receipt, totals: { ...receipt.totals, totalCents: 0 } },
      });
    },
    { times: 1 },
  );

  await page.goto('/products/aster-task-lamp');
  await page.getByRole('button', { name: 'Add to bag' }).click();
  const bag = page.getByRole('link', { name: /Open shopping bag, 1 item/ });
  await bag.click();
  await page.getByLabel('First name').fill('Alex');
  await page.getByLabel('Last name').fill('Morgan');
  await page.getByLabel('Email').fill('alex@example.com');
  await page.getByLabel('Address line 1').fill('100 King Street');
  await page.getByLabel('City').fill('Toronto');
  await page.getByLabel('Province / state').fill('ON');
  await page.getByLabel('Postal / ZIP code').fill('M5V 2T6');
  await page.getByRole('button', { name: 'Get options' }).click();
  await page.getByRole('radio', { name: /Tracked standard/ }).check();

  const placeOrder = page.getByRole('button', { name: 'Place demo order' });
  await placeOrder.click();
  const error = page
    .getByRole('alert')
    .filter({ hasText: 'We need one more thing' });
  await expect(error).toBeVisible();
  await expect(error).toContainText(
    'The commerce service could not complete the request.',
  );
  await expect(bag).toBeVisible();
  await expect(placeOrder).toBeEnabled();

  const [replay] = await Promise.all([
    page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/api/orders',
    ),
    placeOrder.click(),
  ]);
  expect(replay.status()).toBe(200);
  expect(replay.headers()['idempotency-replayed']).toBe('true');
  expect(replay.request().headers()['idempotency-key']).toBe(originalKey);
  expect(await replay.json()).toMatchObject({
    orderId: originalOrderId,
    totals: { totalCents: 16724 },
  });
  await expect(
    page.getByRole('heading', { name: 'Thanks — your demo order is in.' }),
  ).toBeVisible();
  await expect(page.getByText(originalOrderId, { exact: true })).toBeVisible();
});
