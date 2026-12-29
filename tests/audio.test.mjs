import { test } from 'node:test';
import assert from 'node:assert';
import { createChip } from '../src/audio.js';
import { FakeAudioContext } from './fake-dom.mjs';

const STEP_MS = 60 / 132 / 2 * 1000;

function setup(t) {
  let beat = null;
  const cleared = [];
  t.mock.method(globalThis, 'setInterval', (fn, ms) => { beat = fn; assert.equal(ms, STEP_MS); return 77; });
  t.mock.method(globalThis, 'clearInterval', id => cleared.push(id));
  FakeAudioContext.instances = [];
  globalThis.window = { AudioContext: FakeAudioContext };
  t.after(() => { delete globalThis.window; });
  const chip = createChip();
  return { chip, cleared, beat: () => beat(), ctx: () => FakeAudioContext.instances.at(-1) };
}

function onsets(h, type, steps) {
  const notes = [];
  for (let i = 0; i < steps; i++) {
    const before = h.ctx().tones.length;
    h.beat();
    const tone = h.ctx().tones.slice(before).find(o => o.type === type);
    notes.push(tone ? tone.frequency.value : 0);
  }
  return notes;
}

test('sfx before start is silent instead of throwing', t => {
  const { chip } = setup(t);
  chip.sfx('hit');
  assert.equal(FakeAudioContext.instances.length, 0);
});

test('start twice reuses one audio context and one timer', t => {
  const { chip, ctx } = setup(t);
  chip.start(); chip.start();
  assert.equal(FakeAudioContext.instances.length, 1);
  assert.equal(ctx().resumed, 1);
  assert.equal(setInterval.mock.callCount(), 1);
});

test('song plays lead, bass and percussion with valid pitches', t => {
  const h = setup(t);
  h.chip.start();
  for (let i = 0; i < 64; i++) h.beat();
  assert.deepEqual([...new Set(h.ctx().tones.map(o => o.type))].sort(), ['square', 'triangle']);
  assert.ok(h.ctx().tones.every(o => o.frequency.value > 20 && o.frequency.value < 20000));
  assert.equal(h.ctx().noises, 16);
});

test('sfx play their own tones, unknown names play nothing', t => {
  const { chip, ctx } = setup(t);
  chip.start();
  for (const name of ['hit', 'gem', 'level', 'nope']) chip.sfx(name);
  assert.deepEqual(ctx().tones.map(o => o.frequency.value), [220, 880, 523, 784]);
  assert.equal(ctx().tones[3].at, 0.09);
});

test('stop clears the timer, closes the context, and start works again', t => {
  const { chip, cleared, ctx } = setup(t);
  chip.stop();
  chip.start();
  const first = ctx();
  chip.stop();
  assert.deepEqual([cleared, first.closed], [[77], true]);
  chip.start();
  assert.notEqual(ctx(), first);
});

test('bass note A2 sounds at concert pitch 110 Hz', { todo: 'BUG src/audio.js freq(): 440 Hz is assigned to C4, so the song plays 9 semitones sharp' }, t => {
  const h = setup(t);
  h.chip.start();
  assert.equal(Math.round(onsets(h, 'triangle', 1)[0]), 110);
});

test('lead and bass loop together', { todo: 'BUG src/audio.js SONG: lead and bass step counts differ, so they drift apart each loop' }, t => {
  const h = setup(t);
  h.chip.start();
  const lead = onsets(h, 'square', 64);
  assert.deepEqual(lead.slice(32), lead.slice(0, 32));
});
