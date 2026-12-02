import { describe, expect, test, vi } from 'vitest';

import { exportImage, fontFaceCss, imageFileName } from './export-image';

describe('fontFaceCss', () => {
  test('embeds each font as a data URL under its preview family', async () => {
    const css = await fontFaceCss([{ family: 'fx-a', bytes: new Uint8Array([1, 2, 3]).buffer }]);
    expect(css).toBe(
      '@font-face { font-family: "fx-a"; src: url("data:font/sfnt;base64,AQID"); font-weight: 1 1000; }',
    );
  });
});

describe('imageFileName', () => {
  test('names the image after the scenario and fonts', () => {
    expect(imageFileName('Hero', ['Alpha Bold', 'Beta'])).toBe(
      'fontarium-hero-alpha-bold-beta.png',
    );
  });
});

describe('exportImage', () => {
  test('renders a node to a PNG at twice its size and saves it', async () => {
    const node = document.createElement('div');
    node.style.cssText = 'width: 120px; height: 40px; background: white; color: black;';
    node.textContent = 'Fontarium';
    document.body.append(node);
    const save = vi.fn();
    await exportImage(node, [], 'out.png', save);
    node.remove();

    expect(save).toHaveBeenCalledOnce();
    const [file, name] = save.mock.calls[0] as [Blob, string];
    expect(name).toBe('out.png');
    expect(file.type).toBe('image/png');
    const bitmap = await createImageBitmap(file);
    expect([bitmap.width, bitmap.height]).toEqual([240, 80]);
  });
});
