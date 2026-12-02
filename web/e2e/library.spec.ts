import { expect, test } from '@playwright/test';

import { addFonts } from './support';

test('keeps uploaded fonts across reloads and reads their metadata', async ({ page }) => {
  await addFonts(page, 'quicksand-regular.ttf', 'cantarell-vf.otf');
  await page.reload();
  await expect(page.getByText('2 fonts in this browser.')).toBeVisible();

  await page.getByRole('link', { name: 'Details for Quicksand Regular' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Quicksand Regular' })).toBeVisible();
  await expect(page.getByText('SIL Open Font License').first()).toBeVisible();
});

test('previews a font in a layout and exports it as an image', async ({ page }) => {
  await addFonts(page, 'quicksand-regular.ttf');
  await page.getByRole('link', { name: 'Preview', exact: true }).click();
  const stage = page.getByRole('region', { name: 'Hero preview' });
  await expect(stage).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export image' }).click();
  expect((await download).suggestedFilename()).toBe('fontarium-hero-quicksand-regular.png');
});

test('downloads a subset and offers the font as CSS', async ({ page }) => {
  await addFonts(page, 'quicksand-regular.ttf');
  await page.getByRole('link', { name: 'Details for Quicksand Regular' }).click();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download subset' }).click();
  expect((await download).suggestedFilename()).toBe('Quicksand-Regular-subset.woff2');
  await expect(page.getByText(/^Last subset: .* KB, from .* KB\.$/)).toBeVisible();

  const css = page.getByRole('region', { name: 'CSS' });
  await expect(css).toContainText('src: url("./fonts/Quicksand-Regular.woff2") format("woff2");');
});
