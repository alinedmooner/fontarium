import { ArrowLeft } from 'lucide';
import { For, Show } from 'solid-js';

import { formatBytes, plural } from '../../lib/format';
import { Icon } from '../../ui/Icon';
import { SectionHeader } from '../../ui/SectionHeader';
import { Tag } from '../../ui/Badge';
import type { FontEntry } from './font-entry';
import { EMBEDDING_LABELS, LICENSE_LABELS, formatSummary } from './labels';
import './library.css';

/** Sample text for the specimen: every letter of the Latin alphabet. */
const PANGRAM = 'Sphinx of black quartz, judge my vow.';

/** Props for {@link FontDetails}. */
export interface FontDetailsProps {
  /** The font to describe. */
  font: FontEntry;
}

/**
 * Everything read from a font file: names, licence, embedding permissions,
 * axes, named instances, OpenType features and character coverage.
 *
 * @param props - See {@link FontDetailsProps}.
 */
export function FontDetails(props: FontDetailsProps) {
  const info = () => props.font.info;
  const embedding = () => {
    const { permission, noSubsetting, bitmapOnly } = info().embedding;
    return [
      EMBEDDING_LABELS[permission].label,
      noSubsetting && 'No subsetting',
      bitmapOnly && 'Bitmap only',
    ]
      .filter(Boolean)
      .join(' · ');
  };
  const facts = () =>
    [
      ['Family', info().family],
      ['Style', info().style],
      ['Version', info().version],
      ['Designer', info().designer],
      ['Manufacturer', info().manufacturer],
      ['File', `${props.font.fileName} · ${formatBytes(props.font.size)}`],
      ['Glyphs', plural(info().glyphCount, 'glyph', 'glyphs')],
      ['Units per em', String(info().unitsPerEm)],
      ['Embedding', embedding()],
    ].filter((fact): fact is [string, string] => typeof fact[1] === 'string');

  return (
    <article class="font-details">
      <a class="al-btn al-btn--link al-btn--sm font-details__back" href="/">
        <Icon icon={ArrowLeft} class="al-icon--lead" />
        <span class="al-btn__label">Library</span>
      </a>
      <header class="page-intro">
        <p class="al-eyebrow">{formatSummary(info())}</p>
        <h1 class="page-intro__title">{props.font.name}</h1>
      </header>
      <p class="font-details__specimen" style={{ 'font-family': `"${props.font.cssFamily}"` }}>
        {PANGRAM}
      </p>

      <SectionHeader index="01" label="About" title="About this font.">
        <dl class="facts">
          <For each={facts()}>
            {([term, value]) => (
              <div class="facts__row">
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            )}
          </For>
          <div class="facts__row">
            <dt>Licence</dt>
            <dd>
              {LICENSE_LABELS[info().license.kind].long}
              <Show when={info().license.url}>
                {(url) => (
                  <>
                    {' · '}
                    <a href={url()} rel="noreferrer noopener" target="_blank">
                      {url()}
                    </a>
                  </>
                )}
              </Show>
              <Show when={info().license.description}>
                {(description) => <p class="facts__note al-prose">{description()}</p>}
              </Show>
            </dd>
          </div>
        </dl>
      </SectionHeader>

      <Show when={info().isVariable}>
        <SectionHeader index="02" label="Axes" title="Variation axes.">
          <table class="data-table" aria-label="Variation axes">
            <thead>
              <tr>
                <th scope="col">Tag</th>
                <th scope="col">Name</th>
                <th scope="col">Min</th>
                <th scope="col">Default</th>
                <th scope="col">Max</th>
              </tr>
            </thead>
            <tbody>
              <For each={info().axes}>
                {(axis) => (
                  <tr>
                    <td class="data-table__mono">{axis.tag}</td>
                    <td>{axis.name ?? '—'}</td>
                    <td>{axis.min}</td>
                    <td>{axis.default}</td>
                    <td>{axis.max}</td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
          <Show when={info().instances.length > 0}>
            <h3 class="font-details__subhead">Named instances</h3>
            <ul class="al-cluster tag-list" aria-label="Named instances">
              <For each={info().instances}>
                {(instance) => (
                  <li>
                    <Tag>{instance.name}</Tag>
                  </li>
                )}
              </For>
            </ul>
          </Show>
        </SectionHeader>
      </Show>

      <SectionHeader
        index={info().isVariable ? '03' : '02'}
        label="Features"
        title="OpenType features."
      >
        <Show
          when={info().features.length > 0}
          fallback={<p class="muted">This font has no OpenType features.</p>}
        >
          <ul class="al-cluster tag-list" aria-label="OpenType features">
            <For each={info().features}>
              {(feature) => (
                <li>
                  <Tag class="tag--mono">{feature}</Tag>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </SectionHeader>

      <SectionHeader
        index={info().isVariable ? '04' : '03'}
        label="Coverage"
        title="Character coverage."
        description={`${plural(info().coverage.codepoints, 'character', 'characters')} mapped.`}
      >
        <ul class="coverage" aria-label="Character coverage">
          <For each={info().coverage.blocks}>
            {(block) => (
              <li class="coverage__row">
                <span class="coverage__name">{block.name}</span>
                <span class="coverage__count">
                  {block.covered} / {block.total}
                </span>
                <span class="coverage__bar" aria-hidden="true">
                  <span
                    class="coverage__fill"
                    style={{ width: `${String((block.covered / block.total) * 100)}%` }}
                  />
                </span>
              </li>
            )}
          </For>
        </ul>
      </SectionHeader>
    </article>
  );
}
