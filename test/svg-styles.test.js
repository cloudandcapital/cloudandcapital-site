import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { optimize } from 'svgo';

// Cover the ESM build used by Astro as well as SVGO's CommonJS entry point.
const fromAstro = createRequire(import.meta.resolve('astro'));
const { optimize: optimizeCommonJS } = fromAstro('svgo');

test('SVG optimization applies a child selector only to the intended shape', () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <style>g.series > rect[data-kind="actual"] { fill: #246; }</style>
    <g class="series">
      <rect data-kind="actual" width="8" height="12"/>
      <rect data-kind="plan" x="12" width="8" height="20"/>
    </g>
  </svg>`;
  const { data } = optimize(svg, { plugins: ['inlineStyles'] });
  const shapes = data.match(/<rect\b[^>]*>/g);
  assert.equal(shapes?.length, 2);
  assert.match(shapes[0], /style="[^"]*fill:\s*#246/);
  assert.doesNotMatch(shapes[1], /style=|fill=/);
});

test('SVG optimization preserves a shared style on both matching shapes', () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <style>.point { opacity: 0.5; }</style>
    <circle class="point" cx="4" cy="4" r="2"/>
    <circle class="point" cx="18" cy="18" r="2"/>
  </svg>`;
  const { data } = optimizeCommonJS(svg, {
    plugins: [{ name: 'inlineStyles', params: { onlyMatchedOnce: false } }],
  });
  const points = data.match(/<circle\b[^>]*>/g);
  assert.equal(points?.length, 2);
  for (const point of points) assert.match(point, /style="[^"]*opacity:\s*0?\.5/);
});
