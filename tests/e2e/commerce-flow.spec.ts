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

test('re-quotes paid shipping when the cart falls below the free-delivery threshold', async ({
  page,
}) => {
  await page.goto('/products/foldaway-market-tote');
  await page.getByRole('button', { name: 'Add to bag' }).click();
  await page.getByRole('link', { name: /Open shopping bag, 1 item/ }).click();

  await page.getByLabel('First name').fill('Alex');
  await page.getByLabel('Last name').fill('Morgan');
  await page.getByLabel('Email').fill('alex@example.com');
  await page.getByLabel('Address line 1').fill('100 King Street');
  await page.getByLabel('City').fill('Toronto');
  await page.getByLabel('Province / state').fill('ON');
  await page.getByLabel('Postal / ZIP code').fill('M5V 2T6');

  const getOptions = page.getByRole('button', { name: 'Get options' });
  const placeOrder = page.getByRole('button', { name: 'Place demo order' });
  const standard = page.getByRole('radio', { name: /Tracked standard/ });

  await page
    .getByRole('button', { name: 'Increase Foldaway Market Tote quantity' })
    .click();
  await getOptions.click();
  await expect(standard).toHaveAccessibleName(/free/i);
  await expect(standard).toBeChecked();
  await expect(placeOrder).toBeEnabled();

  await page
    .getByRole('button', { name: 'Decrease Foldaway Market Tote quantity' })
    .click();
  await expect(standard).toHaveCount(0);
  await expect(
    page.getByText('Calculated next', { exact: true }),
  ).toBeVisible();
  await expect(placeOrder).toBeDisabled();

  await getOptions.click();
  await expect(standard).toHaveAccessibleName(/\$6\.99/);
  await expect(standard).toBeChecked();
  await expect(placeOrder).toBeEnabled();
  await expect(page.getByText('$55.36', { exact: true })).toBeVisible();

  const [receipt] = await Promise.all([
    page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/api/orders',
    ),
    placeOrder.click(),
  ]);
  expect(receipt.status()).toBe(201);
  expect(await receipt.json()).toMatchObject({
    totals: { subtotalCents: 4200, deliveryCents: 699, totalCents: 5536 },
  });
  await expect(
    page.getByRole('heading', { name: 'Thanks — your demo order is in.' }),
  ).toBeVisible();
  await expect(
    page.getByText(/Reference NS-[A-F0-9]{10} · \$55\.36/),
  ).toBeVisible();
});
