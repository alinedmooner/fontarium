import { fileURLToPath } from 'node:url';

import { expect, type Page } from '@playwright/test';

/**
 * Absolute path of a font fixture shared with the Rust crates.
 * @param name - File name.
 * @returns The path.
 */
export function fixture(name: string): string {
  return fileURLToPath(new URL(`../../crates/font-meta/tests/fixtures/${name}`, import.meta.url));
}

/**
 * Adds fonts to the browser library through the file picker and waits until
 * they are listed.
 * @param page - The page.
 * @param names - Fixture names.
 */
export async function addFonts(page: Page, ...names: string[]): Promise<void> {
  await page.goto('/');
  await page.locator('input[type="file"]').setInputFiles(names.map(fixture));
  const count = names.length === 1 ? '1 font' : `${String(names.length)} fonts`;
  await expect(page.getByText(`${count} in this browser.`)).toBeVisible();
}
