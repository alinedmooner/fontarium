import { expect, test } from '@playwright/test';

import { addFonts } from './support';

test('shares a pairing with someone who has none of the fonts', async ({ page, browser }) => {
  await addFonts(page, 'quicksand-regular.ttf', 'cantarell-vf.otf');
  await page.getByRole('link', { name: 'Pair', exact: true }).click();
  await page.getByRole('button', { name: 'Share link' }).click();
  const link = await page.getByLabel('Private link').inputValue();
  expect(link).toMatch(/\/p\/[0-9a-f]{32}$/);

  const stranger = await browser.newContext();
  const shared = await stranger.newPage();
  await shared.goto(link);
  await expect(shared.getByText('Shared pairing · Hero')).toBeVisible();
  await expect(shared.getByRole('heading', { level: 1 })).toContainText('Quicksand');
  await expect(shared.getByRole('heading', { level: 1 })).toContainText('Cantarell');
  await expect(shared.getByRole('region', { name: 'Hero preview' })).toBeVisible();
  await stranger.close();
});

test('a wrong link says so', async ({ page }) => {
  await page.goto(`/p/${'0'.repeat(32)}`);
  await expect(
    page.getByRole('heading', { name: 'This link does not open anything.' }),
  ).toBeVisible();
});
