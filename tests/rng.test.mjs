import { test } from 'node:test';
import assert from 'node:assert';
import { hashSeed, makeRng, makeStreams } from '../src/rng.js';

test('hashSeed is FNV-1a, so shared seed links keep their meaning', () => {
  assert.equal(hashSeed(''), 0x811c9dc5);
  assert.equal(hashSeed('a'), 0xe40c292c);
  assert.equal(hashSeed('foobar'), 0xbf9cf968);
});

test('zero seed does not collapse to a constant stream', () => {
  const rng = makeRng(0);
  const values = new Set(Array.from({ length: 100 }, () => rng.next()));
  assert.equal(values.size, 100);
});

test('next, range and int stay in bounds and int includes both ends', () => {
  const rng = makeRng(hashSeed('BOUNDS'));
  const ints = new Set();
  for (let i = 0; i < 5000; i++) {
    const n = rng.next(), r = rng.range(-3, 7);
    assert.ok(n >= 0 && n < 1);
    assert.ok(r >= -3 && r < 7);
    ints.add(rng.int(0, 2));
  }
  assert.deepEqual([...ints].sort(), [0, 1, 2]);
});

test('streams differ from each other and drawing from one leaves the rest alone', () => {
  const a = makeStreams('DAWN28'), b = makeStreams('DAWN28');
  for (let i = 0; i < 50; i++) a.map.next();
  assert.equal(a.spawn.next(), b.spawn.next());
  assert.equal(a.loot.next(), b.loot.next());
  assert.equal(a.event.next(), b.event.next());
  const fresh = makeStreams('DAWN28');
  assert.equal(new Set(['map', 'spawn', 'loot', 'event'].map(k => fresh[k].next())).size, 4);
});
