import { createRoot, flush } from 'solid-js';
import { describe, expect, test } from 'vitest';

import { createMemoryWorkspaceStore } from '../../platform/workspace-store';
import { DEFAULT_SAMPLE_TEXT, SAMPLE_TEXT_KEY, createSampleText } from './sample-text';

describe('createSampleText', () => {
  test('starts from the defaults', () => {
    const { text, dispose } = createRoot((dispose) => ({ text: createSampleText(), dispose }));
    expect(text.value()).toEqual(DEFAULT_SAMPLE_TEXT);
    dispose();
  });

  test('loads the saved text', async () => {
    const store = createMemoryWorkspaceStore<{ id: string }>();
    await store.setSetting(SAMPLE_TEXT_KEY, { headline: 'Saved', paragraph: 'Body' });
    const { text, dispose } = createRoot((dispose) => ({
      text: createSampleText(store),
      dispose,
    }));
    await text.loaded;
    flush();
    expect(text.value()).toEqual({ headline: 'Saved', paragraph: 'Body' });
    dispose();
  });

  test('updates a field and saves it', async () => {
    const store = createMemoryWorkspaceStore<{ id: string }>();
    const { text, dispose } = createRoot((dispose) => ({
      text: createSampleText(store),
      dispose,
    }));
    await text.loaded;
    await text.update({ headline: 'New headline' });
    flush();
    expect(text.value().headline).toBe('New headline');
    expect(text.value().paragraph).toBe(DEFAULT_SAMPLE_TEXT.paragraph);
    expect(await store.getSetting(SAMPLE_TEXT_KEY)).toMatchObject({ headline: 'New headline' });
    dispose();
  });

  test('restores the defaults', async () => {
    const { text, dispose } = createRoot((dispose) => ({ text: createSampleText(), dispose }));
    await text.update({ headline: 'Changed' });
    await text.reset();
    flush();
    expect(text.value()).toEqual(DEFAULT_SAMPLE_TEXT);
    dispose();
  });
});
