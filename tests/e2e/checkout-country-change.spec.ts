import { expect, test } from '@playwright/test';

test('recalculates totals and confirms the order for the new destination country', async ({
  page,
}) => {
  await page.goto('/products/aster-task-lamp');
  await page.getByRole('button', { name: 'Add to bag' }).click();
  await expect(
    page.getByRole('link', { name: /Open shopping bag, 1 item/ }),
  ).toBeVisible();
  await page.goto('/checkout');

  const country = page.getByLabel('Country');
  const postalCode = page.getByLabel('Postal / ZIP code');
  const getOptions = page.getByRole('button', { name: 'Get options' });
  const placeOrder = page.getByRole('button', { name: 'Place demo order' });
  const standard = page.getByRole('radio', { name: /Tracked standard/ });

  await page.getByLabel('First name').fill('Alex');
  await page.getByLabel('Last name').fill('Morgan');
  await page.getByLabel('Email').fill('alex@example.com');
  await page.getByLabel('Address line 1').fill('100 King Street');
  await page.getByLabel('City').fill('Toronto');
  await page.getByLabel('Province / state').fill('ON');
  await postalCode.fill('M5V 2T6');
  await getOptions.click();
  await expect(standard).toBeChecked();
  await expect(page.getByText('$167.24', { exact: true })).toBeVisible();

  await country.selectOption('US');
  await expect(standard).toHaveCount(0);
  await expect(placeOrder).toBeDisabled();
  await expect(page.getByText('$167.24', { exact: true })).toHaveCount(0);

  await page.getByLabel('Address line 1').fill('100 Pine Street');
  await page.getByLabel('City').fill('Seattle');
  await page.getByLabel('Province / state').fill('WA');
  await postalCode.fill('98101');
  const [quoteResponse] = await Promise.all([
    page.waitForResponse(
      (candidate) =>
        new URL(candidate.url()).pathname === '/api/delivery/quote' &&
        candidate.request().method() === 'POST',
    ),
    getOptions.click(),
  ]);
  expect(quoteResponse.status()).toBe(200);
  expect(await quoteResponse.json()).toMatchObject({ destination: '98101, US' });
  await expect(standard).toBeChecked();
  await expect(page.getByText('$159.84', { exact: true })).toBeVisible();

  const [response] = await Promise.all([
    page.waitForResponse(
      (candidate) =>
        new URL(candidate.url()).pathname === '/api/orders' &&
        candidate.request().method() === 'POST',
    ),
    placeOrder.click(),
  ]);
  expect(response.request().postDataJSON()).toMatchObject({
    address: {
      line1: '100 Pine Street',
      city: 'Seattle',
      region: 'WA',
      postalCode: '98101',
      country: 'US',
    },
  });
  expect(response.status()).toBe(201);
  const { orderId, totals } = await response.json();
  expect(totals).toEqual({
    subtotalCents: 14800,
    deliveryCents: 0,
    taxCents: 1184,
    totalCents: 15984,
  });
  await expect(
    page.getByRole('heading', { name: 'Thanks — your demo order is in.' }),
  ).toBeVisible();
  await expect(page.getByText(orderId, { exact: true })).toBeVisible();
  await expect(page.getByText(/\$159\.84/)).toBeVisible();
});
