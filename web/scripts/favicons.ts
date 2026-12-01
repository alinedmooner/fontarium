/**
 * Regenerates the favicons in `public/` from the mark defined in
 * `src/brand/mark.ts`. Run after changing the mark: `pnpm brand:favicons`.
 *
 * Favicons cannot read CSS custom properties, so this is the one place that
 * writes the design system's ink (#000000) and paper (#FFFFFF) as literals.
 */
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

import { markSvg } from '../src/brand/mark.ts';

const INK = '#000000';
const PAPER = '#FFFFFF';
const publicDir = new URL('../public/', import.meta.url);

/**
 * Rasterises an SVG with headless Chromium and writes it as a PNG.
 *
 * @param page - A Playwright page to render on.
 * @param page.setContent - Replaces the page markup.
 * @param page.locator - Finds the rendered svg.
 * @param name - File name inside `public/`.
 * @param svg - The SVG markup.
 */
async function writePng(
  page: Awaited<ReturnType<Awaited<ReturnType<typeof chromium.launch>>['newPage']>>,
  name: string,
  svg: string,
): Promise<void> {
  await page.setContent(`<style>html,body{margin:0;background:transparent}</style>${svg}`);
  const image = await page.locator('svg').screenshot({ omitBackground: true });
  await writeFile(new URL(name, publicDir), image);
}

await writeFile(
  new URL('favicon.svg', publicDir),
  `${markSvg({ size: 32, fill: INK, darkFill: PAPER })}\n`,
);

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await writePng(page, 'favicon-32.png', markSvg({ size: 32, fill: INK }));
  // iOS fills transparency with black, so the touch icon sits on a paper tile.
  await writePng(
    page,
    'apple-touch-icon.png',
    markSvg({ size: 180, fill: INK, background: PAPER }),
  );
} finally {
  await browser.close();
}
