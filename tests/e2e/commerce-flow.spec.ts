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

test('requires a fresh delivery quote after the postal code changes', async ({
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
  const placeOrder = page.getByRole('button', { name: 'Place demo order' });
  await expect(placeOrder).toBeEnabled();

  await page.getByLabel('Address line 1').fill('200 Queen Street');
  await expect(placeOrder).toBeEnabled();

  await page.getByLabel('Postal / ZIP code').fill('M5V 3A8');
  await expect(page.getByRole('radio', { name: /Tracked standard/ })).toHaveCount(0);
  await expect(placeOrder).toBeDisabled();

  const [quoteResponse] = await Promise.all([
    page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/delivery/quote' &&
        response.request().method() === 'POST',
    ),
    page.getByRole('button', { name: 'Get options' }).click(),
  ]);
  expect(quoteResponse.status()).toBe(200);
  expect(quoteResponse.request().postDataJSON()).toMatchObject({
    postalCode: 'M5V 3A8',
    country: 'CA',
  });
  expect(await quoteResponse.json()).toMatchObject({
    destination: 'M5V 3A8, CA',
  });
  await page.getByRole('radio', { name: /Priority express/ }).check();
  await expect(placeOrder).toBeEnabled();
  const [orderResponse] = await Promise.all([
    page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/orders' &&
        response.request().method() === 'POST',
    ),
    placeOrder.click(),
  ]);

  expect(orderResponse.request().postDataJSON()).toMatchObject({
    address: {
      line1: '200 Queen Street',
      city: 'Toronto',
      region: 'ON',
      postalCode: 'M5V 3A8',
      country: 'CA',
    },
    deliveryOption: 'express',
  });
  expect(orderResponse.status()).toBe(201);
  const { orderId } = await orderResponse.json();
  expect(orderId).toMatch(/^NS-[A-F0-9]{10}$/);

  await expect(
    page.getByRole('heading', { name: 'Thanks — your demo order is in.' }),
  ).toBeVisible();
  await expect(page.getByText(orderId, { exact: true })).toBeVisible();
});
