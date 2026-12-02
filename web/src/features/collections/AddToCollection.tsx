import { FolderPlus } from 'lucide';
import { Show, createSignal } from 'solid-js';

import { Button } from '../../ui/Button';
import { Select } from '../../ui/Field';
import './collections.css';

/** A collection as the picker offers it. */
export interface CollectionChoice {
  /** Collection id. */
  id: string;
  /** Name. */
  name: string;
  /** Whether the font is already in it. */
  contains: boolean;
}

/** Props for {@link AddToCollection}. */
export interface AddToCollectionProps {
  /** The account's collections. */
  collections: readonly CollectionChoice[];
  /** Adds the font to a collection. */
  onAdd: (id: string) => void;
}

/**
 * Picks a collection for the current font. Defaults to the first collection
 * that does not hold it yet, and says which ones already do.
 *
 * @param props - See {@link AddToCollectionProps}.
 */
export function AddToCollection(props: AddToCollectionProps) {
  const [chosen, setChosen] = createSignal<string>();
  const fallback = () =>
    (props.collections.find((collection) => !collection.contains) ?? props.collections[0])?.id ??
    '';
  const value = () =>
    props.collections.some((collection) => collection.id === chosen())
      ? (chosen() ?? '')
      : fallback();
  const holding = () => props.collections.filter((collection) => collection.contains);

  return (
    <div class="add-to-collection">
      <Show
        when={props.collections.length > 0}
        fallback={
          <p class="muted">
            Group fonts you use together. <a href="/collections">Create a collection</a>
          </p>
        }
      >
        <div class="add-to-collection__row">
          <Select
            label="Collection"
            value={value()}
            options={props.collections.map((collection) => ({
              value: collection.id,
              label: collection.name,
            }))}
            onChange={setChosen}
          />
          <Button
            variant="secondary"
            icon={FolderPlus}
            onClick={() => {
              props.onAdd(value());
            }}
          >
            Add to collection
          </Button>
        </div>
        <Show when={holding().length > 0}>
          <p class="muted add-to-collection__note">
            {`In ${holding()
              .map((collection) => collection.name)
              .join(', ')}.`}
          </p>
        </Show>
      </Show>
    </div>
  );
}
