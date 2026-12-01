import { describe, expect, test } from 'vitest';

import { MARK_PARTS, MARK_VIEWBOX, markSvg, type MarkShape } from './mark';

/** Bounding box of a shape in frame units. */
function bounds(shape: MarkShape) {
  switch (shape.kind) {
    case 'rect':
      return { x0: shape.x, y0: shape.y, x1: shape.x + shape.width, y1: shape.y + shape.height };
    case 'circle':
      return {
        x0: shape.cx - shape.r,
        y0: shape.cy - shape.r,
        x1: shape.cx + shape.r,
        y1: shape.cy + shape.r,
      };
    case 'path': {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', MARK_VIEWBOX);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', shape.d);
      svg.append(path);
      document.body.append(svg);
      const box = path.getBBox();
      svg.remove();
      return { x0: box.x, y0: box.y, x1: box.x + box.width, y1: box.y + box.height };
    }
  }
}

describe('Fontarium mark', () => {
  test('is a geometric f in three parts, ordered left to right for the loader', () => {
    expect(MARK_PARTS.map((part) => part.name)).toEqual(['bar', 'stem', 'dot']);
    expect(MARK_PARTS.map((part) => part.shape.kind)).toEqual(['rect', 'path', 'circle']);
  });

  test('keeps half a unit of clear space inside its 4×4 frame', () => {
    expect(MARK_VIEWBOX).toBe('0 0 4 4');
    for (const part of MARK_PARTS) {
      const box = bounds(part.shape);
      expect(box.x0).toBeGreaterThanOrEqual(0.5);
      expect(box.y0).toBeGreaterThanOrEqual(0.5);
      expect(box.x1).toBeLessThanOrEqual(3.5);
      expect(box.y1).toBeLessThanOrEqual(3.5);
    }
  });

  test('replaces the right arm of the crossbar with a dot on the same line', () => {
    const [bar, , dot] = MARK_PARTS;
    if (bar?.shape.kind !== 'rect' || dot?.shape.kind !== 'circle') throw new Error('shape');
    expect(dot.shape.cy).toBe(bar.shape.y + bar.shape.height / 2);
    expect(dot.shape.r * 2).toBe(bar.shape.height);
  });
});

describe('markSvg', () => {
  const parse = (markup: string) =>
    new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;

  test('builds a standalone svg with the three parts in one fill', () => {
    const svg = parse(markSvg({ size: 32, fill: '#000000' }));
    expect(svg.getAttribute('xmlns')).toBe('http://www.w3.org/2000/svg');
    expect(svg.getAttribute('viewBox')).toBe('0 0 4 4');
    expect(svg.getAttribute('width')).toBe('32');
    expect(svg.querySelectorAll('[data-part]')).toHaveLength(3);
    expect(svg.querySelector('g')?.getAttribute('fill')).toBe('#000000');
  });

  test('can sit on a solid tile', () => {
    const svg = parse(markSvg({ size: 180, fill: '#000000', background: '#FFFFFF' }));
    const tile = svg.querySelector('rect:not([data-part])');
    expect(tile?.getAttribute('fill')).toBe('#FFFFFF');
    expect(tile?.getAttribute('width')).toBe('4');
  });

  test('can follow the operating system colour scheme', () => {
    const markup = markSvg({ size: 32, fill: '#000000', darkFill: '#FFFFFF' });
    expect(markup).toContain('prefers-color-scheme: dark');
    expect(markup).toContain('#FFFFFF');
  });
});
