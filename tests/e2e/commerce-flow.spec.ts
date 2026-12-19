import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Request } from '@playwright/test';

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
  await page.getByRole('button', { name: 'Place demo order' }).press('Enter');

  const confirmation = page.getByRole('heading', { name: 'Thanks — your demo order is in.' });
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Continue shopping' })).toBeFocused();
  await expect(page.getByText(/NS-[A-F0-9]{10}/)).toBeVisible();
});

test('discards a delayed delivery quote after the postal code changes', async ({
  page,
}) => {
  const quotePath = '**/api/delivery/quote';
  const releaseOriginalQuote = Promise.withResolvers<void>();

  await page.route(
    quotePath,
    async (route) => {
      await releaseOriginalQuote.promise;
      await route.fulfill({ response: await route.fetch() });
    },
    { times: 1 },
  );

  await page.goto('/');
  await page.getByRole('button', { name: 'Add to bag' }).first().click();
  await page.getByRole('link', { name: /Open shopping bag, 1 item/ }).click();

  const postalCode = page.getByLabel('Postal / ZIP code');
  const getOptions = page.getByRole('button', { name: 'Get options' });
  const placeOrder = page.getByRole('button', { name: 'Place demo order' });
  const trackedStandard = page.getByRole('radio', { name: /Tracked standard/ });
  const isQuoteRequest = (request: Request) =>
    new URL(request.url()).pathname === '/api/delivery/quote' &&
    request.method() === 'POST';

  await postalCode.fill('M5V 2T6');
  try {
    const [originalRequest] = await Promise.all([
      page.waitForRequest(isQuoteRequest),
      getOptions.click(),
    ]);
    expect(originalRequest.postDataJSON()).toMatchObject({
      postalCode: 'M5V 2T6',
      country: 'CA',
    });

    await postalCode.fill('V6B 1A1');
    await expect(page.getByRole('button', { name: 'Checking…' })).toBeDisabled();
    await expect(placeOrder).toBeDisabled();

    const originalResponse = page.waitForResponse(
      (response) => response.request() === originalRequest,
    );
    releaseOriginalQuote.resolve();
    expect((await originalResponse).ok()).toBe(true);

    await expect(getOptions).toBeEnabled();
    await expect(trackedStandard).toHaveCount(0);
    await expect(placeOrder).toBeDisabled();

    const [updatedRequest] = await Promise.all([
      page.waitForRequest(isQuoteRequest),
      getOptions.click(),
    ]);
    expect(updatedRequest.postDataJSON()).toMatchObject({
      postalCode: 'V6B 1A1',
      country: 'CA',
    });
    await expect(trackedStandard).toBeChecked();
    await expect(placeOrder).toBeEnabled();
  } finally {
    releaseOriginalQuote.resolve();
  }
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

test('confirms the order with the street address edited after quoting', async ({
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
  await page.getByLabel('Address line 1').fill('200 Queen Street');
  const [orderResponse] = await Promise.all([
    page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/orders' &&
        response.request().method() === 'POST',
    ),
    page.getByRole('button', { name: 'Place demo order' }).click(),
  ]);

  expect(orderResponse.request().postDataJSON()).toMatchObject({
    address: {
      line1: '200 Queen Street',
      city: 'Toronto',
      region: 'ON',
      postalCode: 'M5V 2T6',
      country: 'CA',
    },
    deliveryOption: 'standard',
  });
  expect(orderResponse.status()).toBe(201);
  const { orderId } = await orderResponse.json();
  expect(orderId).toMatch(/^NS-[A-F0-9]{10}$/);

  await expect(
    page.getByRole('heading', { name: 'Thanks — your demo order is in.' }),
  ).toBeVisible();
  await expect(page.getByText(orderId, { exact: true })).toBeVisible();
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
