import { Pencil, Plus, Trash2, X } from 'lucide';
import { For, Show, createSignal } from 'solid-js';

import { Button, IconButton } from '../../ui/Button';
import { TextField } from '../../ui/Field';
import './collections.css';

/** A font as a collection lists it. */
export interface CollectionFontItem {
  /** Server font id. */
  id: string;
  /** Content hash; also the library id. */
  hash: string;
  /** Family and style. */
  name: string;
  /** Whether it is in this browser's library, so its details can open. */
  inLibrary: boolean;
}

/** A collection as the view shows it. */
export interface CollectionItem {
  /** Collection id. */
  id: string;
  /** Name. */
  name: string;
  /** Fonts, in order. */
  fonts: readonly CollectionFontItem[];
}

/** Props for {@link CollectionsView}. */
export interface CollectionsViewProps {
  /** Collections, in display order. */
  collections: readonly CollectionItem[];
  /** Creates a collection. */
  onCreate: (name: string) => void;
  /** Renames a collection. */
  onRename: (id: string, name: string) => void;
  /** Deletes a collection. */
  onDelete: (id: string) => void;
  /** Takes a font (by hash) out of a collection. */
  onRemoveFont: (id: string, hash: string) => void;
}

/**
 * The account's collections: create, rename and delete them, and take fonts
 * out. Presentational; fonts are added from a font's details.
 *
 * @param props - See {@link CollectionsViewProps}.
 */
export function CollectionsView(props: CollectionsViewProps) {
  const [draft, setDraft] = createSignal('');
  const [editing, setEditing] = createSignal<string>();
  const [newName, setNewName] = createSignal('');

  return (
    <div class="collections">
      <form
        class="collections__create"
        onSubmit={(event) => {
          event.preventDefault();
          const name = draft().trim();
          if (!name) return;
          props.onCreate(name);
          setDraft('');
        }}
      >
        <TextField label="New collection" value={draft()} onInput={setDraft} />
        <Button type="submit" variant="secondary" icon={Plus}>
          Create
        </Button>
      </form>

      <Show when={props.collections.length > 0} fallback={<p class="muted">No collections yet.</p>}>
        <ul class="collections__list">
          <For each={props.collections}>
            {(collection) => (
              <li class="collections__item">
                <Show
                  when={editing() === collection.id}
                  fallback={
                    <div class="collections__head">
                      <h2 class="collections__name">{collection.name}</h2>
                      <span class="al-eyebrow">{`${String(collection.fonts.length)} ${collection.fonts.length === 1 ? 'font' : 'fonts'}`}</span>
                      <div class="collections__actions">
                        <IconButton
                          icon={Pencil}
                          label={`Rename ${collection.name}`}
                          onClick={() => {
                            setNewName(collection.name);
                            setEditing(collection.id);
                          }}
                        />
                        <IconButton
                          icon={Trash2}
                          label={`Delete ${collection.name}`}
                          onClick={() => {
                            props.onDelete(collection.id);
                          }}
                        />
                      </div>
                    </div>
                  }
                >
                  <form
                    class="collections__rename"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const name = newName().trim();
                      if (name) props.onRename(collection.id, name);
                      setEditing(undefined);
                    }}
                  >
                    <TextField label="Name" value={newName()} onInput={setNewName} />
                    <Button type="submit" size="sm">
                      Save
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditing(undefined);
                      }}
                    >
                      Cancel
                    </Button>
                  </form>
                </Show>
                <Show
                  when={collection.fonts.length > 0}
                  fallback={<p class="muted">No fonts yet. Add them from a font’s details.</p>}
                >
                  <ul class="collections__fonts">
                    <For each={collection.fonts}>
                      {(font) => (
                        <li class="collections__font">
                          <Show when={font.inLibrary} fallback={<span>{font.name}</span>}>
                            <a href={`/fonts/${font.hash}`}>{font.name}</a>
                          </Show>
                          <IconButton
                            icon={X}
                            label={`Remove ${font.name} from ${collection.name}`}
                            onClick={() => {
                              props.onRemoveFont(collection.id, font.hash);
                            }}
                          />
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </div>
  );
}
