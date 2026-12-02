import { createEffect } from 'solid-js';

import { useAccount } from '../../app/account';
import { useApi } from '../share/context';
import { createCollections, type CollectionsController } from './collections';

/**
 * The account's collections, loaded whenever someone is signed in.
 *
 * @returns The controller.
 */
export function useCollections(): CollectionsController {
  const account = useAccount();
  const collections = createCollections(useApi());
  createEffect(
    () => account.state().status,
    (status) => {
      if (status === 'signed-in') void collections.refresh();
    },
  );
  return collections;
}
