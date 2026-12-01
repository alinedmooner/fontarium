import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { httpStatus } from '@solidjs/web';

/** Route options: report a 404 status when server rendering is enabled. */
export const route = {
  preload: () => {
    httpStatus(404);
  },
} satisfies RouteDefinition;

/**
 * Catch-all page for unknown paths.
 */
export default function NotFound() {
  return (
    <main id="main" tabindex="-1" class="al-container page">
      <Title>Not found · Fontarium</Title>
      <h1>Page not found.</h1>
      <p>
        <a href="/">Back to Fontarium</a>
      </p>
    </main>
  );
}
