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
  await page.getByRole('button', { name: 'Place demo order' }).click();

  await expect(
    page.getByRole('heading', { name: 'Thanks — your demo order is in.' }),
  ).toBeVisible();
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
