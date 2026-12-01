import { pageRoutes } from 'virtual:file-routes';
import { createRouter, intentPreload } from '@solidjs/router';
import { fileRoutes } from '@solidjs/router/fs';

/**
 * Application router built from the files in `src/routes/`.
 *
 * Each route module is code-split; `intentPreload()` warms a route's code when
 * the pointer rests on, focuses or touches a link to it.
 */
export const Router = createRouter({
  routes: fileRoutes(pageRoutes),
  preloadLinks: intentPreload(),
});

/** Typed path builders for every route, e.g. `paths()` for `/`. */
export const { paths } = Router;
