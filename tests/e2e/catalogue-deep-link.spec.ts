import { expect, test } from '@playwright/test';

test('a case-insensitive category deep link marks the matching filter and preserves it when sorting', async ({
  page,
}) => {
  await page.goto('/?category=carry&sort=price-asc');
  const filters = page.getByRole('complementary', { name: 'Catalogue filters' });
  const carry = filters.getByRole('link', { name: /^Carry / });
  await expect(page.getByText('No matching products')).toHaveCount(0);
  await expect(carry).toHaveClass(/bg-muted font-medium/);
  await expect(carry).toHaveAttribute('aria-current', 'page');
  await page.getByLabel('Sort products').selectOption('price-desc');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page).toHaveURL(/category=Carry&sort=price-desc/);
  await expect(carry).toHaveAttribute('aria-current', 'page');
});
