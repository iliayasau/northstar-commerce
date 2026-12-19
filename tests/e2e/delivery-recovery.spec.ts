import { expect, test } from '@playwright/test';

test('retries a failed delivery quote without losing the address', async ({
  page,
}) => {
  const outageMessage = 'Delivery options are temporarily unavailable.';
  await page.route(
    '**/api/delivery/quote',
    (route) => route.fulfill({ status: 503, json: { message: outageMessage } }),
    { times: 1 },
  );

  await page.goto('/');
  await page.getByRole('button', { name: 'Add to bag' }).first().click();
  await page.getByRole('link', { name: /Open shopping bag, 1 item/ }).click();

  const street = page.getByLabel('Address line 1');
  const postalCode = page.getByLabel('Postal / ZIP code');
  const getOptions = page.getByRole('button', { name: 'Get options' });
  const placeOrder = page.getByRole('button', { name: 'Place demo order' });
  const options = page.getByRole('group', { name: 'Choose a delivery option' });

  await street.fill('100 King Street');
  await postalCode.fill('M5V 2T6');
  await getOptions.click();

  const error = page.getByRole('alert').filter({ hasText: outageMessage });
  await expect(error).toBeVisible();
  await expect(options).toHaveCount(0);
  await expect(placeOrder).toBeDisabled();
  await expect(getOptions).toBeEnabled();
  await expect(street).toHaveValue('100 King Street');
  await expect(postalCode).toHaveValue('M5V 2T6');

  const [retryResponse] = await Promise.all([
    page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/delivery/quote' &&
        response.request().method() === 'POST',
    ),
    getOptions.click(),
  ]);

  expect(retryResponse.status()).toBe(200);
  expect(retryResponse.request().postDataJSON()).toMatchObject({
    postalCode: 'M5V 2T6',
    country: 'CA',
  });
  await expect(error).toHaveCount(0);
  await expect(
    options.getByRole('radio', { name: /Tracked standard/ }),
  ).toBeChecked();
  await expect(placeOrder).toBeEnabled();
});
