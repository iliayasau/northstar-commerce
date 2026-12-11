import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('searches the catalogue and exposes accessible results', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('searchbox', { name: 'Search the product catalogue' })
    .first()
    .fill('lamp');
  await page
    .getByRole('searchbox', { name: 'Search the product catalogue' })
    .first()
    .press('Enter');

  await expect(
    page.getByRole('heading', { name: 'Results for “lamp”' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Aster Task Lamp', exact: true }),
  ).toBeVisible();

  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test('adds a product and completes the address and delivery flow', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add to bag' }).first().click();
  await page.getByRole('link', { name: /Open shopping bag, 1 item/ }).click();

  await page.getByLabel('First name').fill('Alex');
  await page.getByLabel('Last name').fill('Morgan');
  await page.getByLabel('Email').fill('alex@example.com');
  await page.getByLabel('Address line 1').fill('100 King Street');
  await page.getByLabel('City').fill('Toronto');
  await page.getByLabel('Province / state').fill('ON');
  await page.getByLabel('Postal / ZIP code').fill('M5V 2T6');
  await page.getByRole('button', { name: 'Get options' }).click();

  await expect(page.getByText('Tracked standard')).toBeVisible();
  await page.getByRole('radio', { name: /Tracked standard/ }).check();
  await page.getByRole('button', { name: 'Place demo order' }).click();

  await expect(
    page.getByRole('heading', { name: 'Thanks — your demo order is in.' }),
  ).toBeVisible();
  await expect(page.getByText(/NS-[A-F0-9]{10}/)).toBeVisible();
});

test('announces delivery quote progress, availability, and expiry', async ({ page }) => {
  const releaseQuote = Promise.withResolvers<void>();
  await page.route('**/api/delivery/quote', async (route) => {
    await releaseQuote.promise;
    await route.continue();
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Add to bag' }).first().click();
  await page.getByRole('link', { name: /Open shopping bag, 1 item/ }).click();
  const postalCode = page.getByLabel('Postal / ZIP code');
  const status = page.getByRole('status').filter({ hasText: /delivery options/i });
  const placeOrder = page.getByRole('button', { name: 'Place demo order' });

  await postalCode.fill('M5V 2T6');
  await page.getByRole('button', { name: 'Get options' }).click();
  try {
    await expect(status).toHaveText('Checking delivery options.');
    await expect(placeOrder).toBeDisabled();
  } finally {
    releaseQuote.resolve();
  }

  await expect(status).toHaveText('Delivery options are ready.');
  await expect(page.getByRole('radio', { name: /Tracked standard/ })).toBeVisible();
  await expect(placeOrder).toBeEnabled();

  await postalCode.fill('M5V 3L9');
  await expect(status).toHaveText('Delivery options changed. Request a new quote.');
  await expect(page.getByRole('radio', { name: /Tracked standard/ })).toHaveCount(0);
  await expect(placeOrder).toBeDisabled();
});
