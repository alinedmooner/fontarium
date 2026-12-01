import type { ParentProps } from 'solid-js';
import { HydrationScript } from '@solidjs/web';

import { THEME_BOOT_SCRIPT } from './app/theme';

/**
 * HTML document shell, picked up by the Solid Vite plugin in place of an
 * `index.html`. It is prerendered at build time.
 *
 * The inline script applies the saved theme before first paint; it is the
 * only JavaScript in the shell.
 *
 * @param props - The rendered application.
 */
export default function Document(props: ParentProps) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="Preview your own fonts in real layouts, compare them and pair them."
        />
        <link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <title>Fontarium</title>
        {/* A constant authored in theme.ts; no user input reaches it. */}
        {/* eslint-disable-next-line solid/no-innerhtml */}
        <script innerHTML={THEME_BOOT_SCRIPT} />
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
