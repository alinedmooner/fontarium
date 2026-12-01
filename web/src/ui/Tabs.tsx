import type { Element } from 'solid-js';
import { Show, createContext, createUniqueId, useContext } from 'solid-js';

import { cx } from './cx';

/** Shared state between the parts of one {@link Tabs} group. */
interface TabsContextValue {
  value: () => string;
  label: () => string;
  select: (value: string) => void;
  id: (part: 'tab' | 'panel', value: string) => string;
}

const TabsContext = createContext<TabsContextValue>();

/** Props for {@link Tabs}. */
export interface TabsProps {
  /** The selected tab's value. Tabs are always controlled. */
  value: string;
  /** Receives the value of the tab the user selects. */
  onChange: (value: string) => void;
  /** Accessible name of the tab list. */
  label: string;
  /** A {@link Tabs.List} and its {@link Tabs.Panel}s. */
  children?: Element;
}

/**
 * Tabs as a compound component: `Tabs` owns the state and `Tabs.List`,
 * `Tabs.Tab` and `Tabs.Panel` read it from context, so callers compose the
 * markup freely while the ARIA wiring stays in one place.
 *
 * @param props - See {@link TabsProps}.
 * @example
 * <Tabs value={tab()} onChange={setTab} label="Scenario">
 *   <Tabs.List>
 *     <Tabs.Tab value="hero">Hero</Tabs.Tab>
 *   </Tabs.List>
 *   <Tabs.Panel value="hero">…</Tabs.Panel>
 * </Tabs>
 */
function TabsRoot(props: TabsProps) {
  const base = createUniqueId();
  const context: TabsContextValue = {
    value: () => props.value,
    label: () => props.label,
    select: (value) => {
      props.onChange(value);
    },
    id: (part, value) => `${base}-${part}-${value}`,
  };
  return <TabsContext value={context}>{props.children}</TabsContext>;
}

/** Props for {@link Tabs.List}. */
export interface TabsListProps {
  /** Segmented control look instead of the underline. */
  segmented?: boolean;
  /** Compact size. */
  small?: boolean;
  /** Extra classes. */
  class?: string;
  /** The {@link Tabs.Tab} buttons. */
  children?: Element;
}

/**
 * The `tablist` row.
 *
 * @param props - See {@link TabsListProps}.
 */
function TabsList(props: TabsListProps) {
  const context = useContext(TabsContext);
  return (
    <div
      role="tablist"
      aria-label={context.label()}
      class={cx(
        'al-tabs',
        props.segmented && 'al-tabs--segmented',
        props.small && 'al-tabs--sm',
        props.class,
      )}
    >
      {props.children}
    </div>
  );
}

/** Props for {@link Tabs.Tab}. */
export interface TabProps {
  /** Value selected by this tab. */
  value: string;
  /** Skipped by the keyboard and not clickable. */
  disabled?: boolean;
  /** The tab's label. */
  children?: Element;
}

/** Keys that move between tabs, per the WAI-ARIA tabs pattern. */
const NAVIGATION_KEYS = new Set(['ArrowRight', 'ArrowLeft', 'Home', 'End']);

/**
 * One tab. Selected on click; arrow keys, Home and End move the selection
 * across enabled tabs (wrapping around) and focus follows it.
 *
 * @param props - See {@link TabProps}.
 */
function Tab(props: TabProps) {
  const context = useContext(TabsContext);
  const selected = () => context.value() === props.value;

  const onKeyDown = (event: KeyboardEvent & { currentTarget: HTMLButtonElement }) => {
    if (!NAVIGATION_KEYS.has(event.key)) return;
    event.preventDefault();
    const list = event.currentTarget.closest('[role="tablist"]');
    if (!list) return;
    const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)')];
    const index = tabs.indexOf(event.currentTarget);
    const count = tabs.length;
    const nextIndex =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? count - 1
          : (index + (event.key === 'ArrowRight' ? 1 : count - 1)) % count;
    const next = tabs[nextIndex];
    const value = next?.dataset.value;
    if (!next || value === undefined) return;
    next.focus();
    context.select(value);
  };

  return (
    <button
      type="button"
      role="tab"
      class="al-tab"
      id={context.id('tab', props.value)}
      data-value={props.value}
      aria-selected={selected() ? 'true' : 'false'}
      aria-controls={selected() ? context.id('panel', props.value) : undefined}
      tabindex={selected() ? 0 : -1}
      disabled={props.disabled}
      onClick={() => {
        context.select(props.value);
      }}
      onKeyDown={onKeyDown}
    >
      {props.children}
    </button>
  );
}

/** Props for {@link Tabs.Panel}. */
export interface TabPanelProps {
  /** The tab value that shows this panel. */
  value: string;
  /** Extra classes. */
  class?: string;
  /** Panel content; rendered only while selected. */
  children?: Element;
}

/**
 * Panel shown while its tab is selected, labelled by that tab.
 *
 * @param props - See {@link TabPanelProps}.
 */
function TabPanel(props: TabPanelProps) {
  const context = useContext(TabsContext);
  return (
    <Show when={context.value() === props.value}>
      <div
        role="tabpanel"
        id={context.id('panel', props.value)}
        aria-labelledby={context.id('tab', props.value)}
        tabindex="0"
        class={props.class}
      >
        {props.children}
      </div>
    </Show>
  );
}

/** Tabs compound component. See {@link TabsRoot}. */
export const Tabs = Object.assign(TabsRoot, { List: TabsList, Tab, Panel: TabPanel });
