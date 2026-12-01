import type { ParentProps } from 'solid-js';
import { HydrationScript } from '@solidjs/web';

/**
 * HTML document shell, picked up by the Solid Vite plugin in place of an
 * `index.html`. It is prerendered at build time and ships no client JavaScript.
 *
 * @param props - The rendered application.
 */
export default function Document(props: ParentProps) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Fontarium</title>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
