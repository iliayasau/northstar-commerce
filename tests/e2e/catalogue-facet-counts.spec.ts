import { expect, test } from '@playwright/test';

test('category counts match the active search across category navigation', async ({ page }) => {
  await page.goto('/?q=lamp');
  const filters = page.getByRole('complementary', { name: 'Catalogue filters' });
  await expect(filters.getByRole('link', { name: 'All products 1' })).toBeVisible();
  await expect(filters.getByRole('link', { name: 'Workplace 1' })).toBeVisible();
  const audio = filters.getByRole('link', { name: 'Audio 0' });
  await expect(audio).toBeVisible();
  await audio.click();
  await expect(page.getByText('No matching products')).toBeVisible();
  await filters.getByRole('link', { name: 'All products 1' }).click();
  await expect(page.getByRole('link', { name: 'Aster Task Lamp', exact: true })).toBeVisible();
  await page.goto('/');
  await expect(filters.getByRole('link', { name: 'All products 15' })).toBeVisible();
  await expect(filters.getByRole('link', { name: 'Audio 2' })).toBeVisible();
});
