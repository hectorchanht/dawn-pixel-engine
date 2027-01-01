import { test } from 'node:test';
import assert from 'node:assert';
import { PALETTE, SPRITES, buildAtlas } from '../src/sprites.js';
import { FakeElement } from './fake-dom.mjs';

test('every sprite is 8x8 and uses only palette characters', () => {
  for (const [name, rows] of Object.entries(SPRITES)) {
    assert.equal(rows.length, 8, name);
    rows.forEach((row, y) => {
      assert.equal(row.length, 8, `${name} row ${y}`);
      for (const c of row) assert.ok(c in PALETTE, `${name} row ${y} has unknown '${c}'`);
    });
  }
});

test('atlas gives each sprite its own cell and paints every solid pixel', t => {
  const canvas = new FakeElement();
  globalThis.document = { createElement: () => canvas };
  t.after(() => { delete globalThis.document; });
  const names = Object.keys(SPRITES);
  const atlas = buildAtlas(4);
  assert.equal(atlas.cell, 32);
  assert.deepEqual([canvas.width, canvas.height], [32 * names.length, 32]);
  assert.deepEqual(names.map(n => atlas.index[n]), names.map((_, i) => i * 32));
  const rects = canvas.ctx.calls.filter(c => c.op === 'fillRect');
  const solid = names.flatMap(n => [...SPRITES[n].join('')]).filter(c => c !== '.').length;
  assert.equal(rects.length, solid);
  names.forEach((name, i) => {
    const painted = rects.filter(r => Math.floor(r.args[0] / 32) === i).length;
    assert.equal(painted, [...SPRITES[name].join('')].filter(c => c !== '.').length, name);
  });
  for (const { args: [x, y, w, h] } of rects) {
    assert.ok(x >= 0 && x + w <= canvas.width && y >= 0 && y + h <= canvas.height);
  }
  assert.deepEqual([rects[0].args, rects[0].fillStyle], [[8, 0, 4, 4], PALETTE.K]);
});
