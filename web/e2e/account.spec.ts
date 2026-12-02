import { expect, test } from '@playwright/test';

import { addFonts } from './support';

test('signs in, collects a font and publishes it to the gallery', async ({ page, browser }) => {
  await addFonts(page, 'quicksand-regular.ttf');
  await page.getByRole('link', { name: 'Sign in with GitHub' }).click();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();

  await page.getByRole('link', { name: 'Collections', exact: true }).click();
  await page.getByLabel('New collection').fill('Display');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('heading', { name: 'Display' })).toBeVisible();

  await page.getByRole('link', { name: 'Library', exact: true }).click();
  await page.getByRole('link', { name: 'Details for Quicksand Regular' }).click();
  await page.getByRole('button', { name: 'Add to collection' }).click();
  await expect(page.getByText('In Display.')).toBeVisible();

  await page.getByRole('button', { name: 'Publish to the gallery' }).click();
  await expect(page.getByText('Public in the gallery.')).toBeVisible();

  const visitor = await browser.newContext();
  const gallery = await visitor.newPage();
  await gallery.goto('/gallery');
  await expect(gallery.getByRole('heading', { name: 'Quicksand Regular' })).toBeVisible();
  await visitor.close();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('link', { name: 'Sign in with GitHub' })).toBeVisible();
});
