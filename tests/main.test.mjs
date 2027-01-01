import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createSim, stepSim } from '../src/sim.hot.js';
import { bootMain } from './fake-dom.mjs';

async function boot(t, options) {
  const env = await bootMain(options);
  t.after(env.restore);
  return env;
}
async function press(env, key) { await env.win.fire('keydown', { key }); }
async function release(env, key) { await env.win.fire('keyup', { key }); }

test('index.html has every element main.js looks up', () => {
  const html = readFileSync('index.html', 'utf8');
  const source = readFileSync('src/main.js', 'utf8');
  const ids = new Set([...source.matchAll(/getElementById\('(\w+)'\)/g)].map(m => m[1]));
  assert.ok(ids.size >= 8);
  for (const id of ids) assert.match(html, new RegExp(`id="${id}"`), id);
  const levelup = html.match(/id="levelup"[\s\S]*?<\/div>/)[0];
  assert.equal(levelup.match(/<button/g).length, 3);
});

test('seed from the link is uppercased, used by the sim, and the URL is left alone', async t => {
  const env = await boot(t, { search: '?seed=dawn28' });
  assert.equal(env.engine.seed, 'DAWN28');
  assert.equal(env.engine.sim().seed, 'DAWN28');
  assert.deepEqual(env.replacedUrls, []);
});

test('no seed: one is made and written to the URL, other params kept', async t => {
  const env = await boot(t, { search: '?ref=x' });
  assert.match(env.engine.seed, /^[0-9A-Z]+$/);
  assert.deepEqual(env.replacedUrls, [`?ref=x&seed=${env.engine.seed}`]);
});

test('sim waits for start, then browser play matches a headless run at any frame rate', async t => {
  for (const frameMs of [7, 16, 41]) {
    const env = await boot(t);
    env.frame(frameMs);
    assert.equal(env.engine.sim().tick, 0);
    await env.elements.start.fire('click');
    assert.equal(env.elements.start.style.display, 'none');
    for (let ms = 0; ms < 3000; ms += frameMs) env.frame(frameMs);
    const live = env.engine.sim();
    assert.ok(live.tick > 170 && live.tick < 185, `tick ${live.tick}`);
    const headless = createSim('DAWN28');
    while (headless.tick < live.tick) stepSim(headless, { x: 0, y: 0 });
    assert.equal(live.hash, headless.hash);
    env.restore();
  }
});

test('a long background pause does not fast-forward the sim', async t => {
  const env = await boot(t);
  env.engine.start();
  env.frame(60000);
  assert.ok(env.engine.sim().tick <= 15, `tick ${env.engine.sim().tick}`);
});

test('WASD and arrows move the player, release stops it', async t => {
  const env = await boot(t);
  env.engine.start();
  const sim = env.engine.sim();
  for (const [key, axis, sign] of [['D', 'px', 1], ['a', 'px', -1], ['ArrowRight', 'px', 1], ['ArrowLeft', 'px', -1], ['s', 'py', 1], ['w', 'py', -1], ['ArrowDown', 'py', 1], ['ArrowUp', 'py', -1]]) {
    const before = sim[axis];
    await press(env, key);
    env.frame(50);
    await release(env, key);
    assert.equal(Math.sign(sim[axis] - before), sign, key);
  }
  const { px, py } = sim;
  env.frame(50);
  assert.deepEqual([sim.px, sim.py], [px, py]);
});

test('touch drag starts the game and steers, lifting the finger stops', async t => {
  const env = await boot(t);
  const canvas = env.elements.game, sim = env.engine.sim();
  await canvas.fire('pointerdown', { clientX: 100, clientY: 100 });
  await canvas.fire('pointermove', { clientX: 60, clientY: 100 });
  env.frame(50);
  assert.ok(sim.px < 0);
  await env.win.fire('pointerup');
  const px = sim.px;
  env.frame(50);
  assert.equal(sim.px, px);
});

test('level-up shows the picker and each choice applies its own upgrade', async t => {
  const choices = [
    [env => press(env, '1'), 'dmg', 26],
    [env => press(env, '2'), 'fireRate', 3.8],
    [env => env.upgradeButtons[2].fire('click'), 'speed', 188],
  ];
  for (const [choose, stat, value] of choices) {
    const env = await boot(t);
    env.engine.start();
    const sim = env.engine.sim();
    await press(env, '1');
    assert.equal(sim.dmg, 20);
    sim.pendingLevel = true;
    env.frame(50);
    assert.equal(env.elements.levelup.style.display, 'flex');
    assert.equal(sim.tick, 0);
    await choose(env);
    assert.equal(sim[stat], value);
    assert.equal(env.elements.levelup.style.display, 'none');
    env.frame(50);
    assert.ok(sim.tick > 0);
    env.restore();
  }
});

test('game over shows the result with the seed', async t => {
  const env = await boot(t);
  const sim = env.engine.sim();
  sim.over = true; sim.kills = 12; sim.time = 34.9;
  env.frame(16);
  assert.equal(env.elements.over.style.display, 'flex');
  for (const part of ['34s', '12', 'DAWN28']) assert.ok(env.elements.overtext.textContent.includes(part), part);
});

test('live enemies, gems and trees are all drawn', async t => {
  const env = await boot(t);
  const sim = env.engine.sim();
  sim.ealive[0] = 1; sim.etype[0] = 2; sim.galive[0] = 1;
  const ctx = env.elements.game.ctx;
  ctx.calls.length = 0;
  env.frame(16);
  const draws = ctx.calls.filter(c => c.op === 'drawImage');
  assert.equal(draws.length, sim.trees.length + 3);
  assert.ok(draws.every(d => Number.isFinite(d.args[1])));
});

test('share copies a link that opens the same seed', async t => {
  const env = await boot(t);
  await env.elements.share.fire('click');
  assert.ok(env.copied[0].endsWith('https://game.test/play/?seed=DAWN28'), env.copied[0]);
});

test('share falls back to a prompt when the clipboard is blocked', async t => {
  const env = await boot(t, { clipboardFails: true });
  await env.elements.share.fire('click');
  assert.equal(env.prompted.length, 1);
  assert.ok(env.prompted[0].includes('?seed=DAWN28'));
});

test('share link keeps a seed with special characters', { todo: 'BUG src/main.js: seed is not URL-encoded in the share link' }, async t => {
  const env = await boot(t, { search: '?seed=A%26B' });
  await env.elements.share.fire('click');
  const link = new URL(env.copied[0].split(' ').at(-1));
  assert.equal(link.searchParams.get('seed'), 'A&B');
});

test('an interrupted touch stops the player', { todo: 'BUG src/main.js: no pointercancel handler, so the player keeps walking' }, async t => {
  const env = await boot(t);
  const canvas = env.elements.game, sim = env.engine.sim();
  await canvas.fire('pointerdown', { clientX: 100, clientY: 100 });
  await canvas.fire('pointermove', { clientX: 140, clientY: 100 });
  await canvas.fire('pointercancel');
  await env.win.fire('pointercancel');
  env.frame(50);
  assert.equal(sim.px, 0);
});
