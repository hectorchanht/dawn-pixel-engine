import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createSim, stepSim } from '../src/sim.hot.js';
import { SPRITES } from '../src/sprites.js';
import { bootMain, FakeAudioContext } from './fake-dom.mjs';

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
  await canvas.fire('pointermove', { clientX: 20, clientY: 100 });
  env.frame(50);
  assert.equal(sim.px, px);
  await press(env, 'd');
  env.frame(50);
  assert.ok(sim.px > px);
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

test('each kill and each level-up plays its sound once', async t => {
  const env = await boot(t);
  env.engine.start();
  const sim = env.engine.sim(), { tones } = FakeAudioContext.instances.at(-1);
  const played = () => tones.splice(0).map(o => o.frequency.value);
  sim.kills = 1;
  env.frame(1);
  assert.deepEqual(played(), [220]);
  sim.level = 2;
  env.frame(1);
  assert.deepEqual(played(), [523, 784]);
  env.frame(1);
  assert.deepEqual(played(), []);
});

test('the HUD and xp bar show the live run', async t => {
  const env = await boot(t);
  const sim = env.engine.sim();
  Object.assign(sim, { time: 34.9, kills: 12, level: 3, php: 41.2, xp: 2, xpNext: 8 });
  sim.ealive[0] = 1;
  env.frame(16);
  for (const part of ['34s', '💀 12', 'Lv3', '❤️ 42', 'seed DAWN28', '/1敵']) assert.ok(env.elements.hud.textContent.includes(part), part);
  assert.equal(env.elements.xpfill.style.width, '25%');
  sim.xp = 20;
  env.frame(16);
  assert.equal(env.elements.xpfill.style.width, '100%');
});

test('resize refits the canvas and the camera stays centred on the player', async t => {
  const env = await boot(t);
  const canvas = env.elements.game, sim = env.engine.sim();
  assert.deepEqual([canvas.width, canvas.height], [640, 1136]);
  globalThis.innerWidth = 800; globalThis.innerHeight = 400;
  await env.win.fire('resize');
  assert.deepEqual([canvas.width, canvas.height], [1600, 800]);
  sim.px = 30; sim.py = -10;
  canvas.ctx.calls.length = 0;
  env.frame(16);
  assert.deepEqual(canvas.ctx.calls.find(c => c.op === 'translate').args, [800 - 60, 400 + 20]);
});

test('each enemy type is drawn with its own sprite at its own position', async t => {
  const env = await boot(t);
  const sim = env.engine.sim(), { ctx } = env.elements.game;
  const column = name => Object.keys(SPRITES).indexOf(name) * 32;
  ['slime', 'runner', 'tank'].forEach((name, type) => {
    sim.ealive.fill(0);
    sim.ealive[5] = 1; sim.etype[5] = type; sim.ex[5] = 100; sim.ey[5] = 50;
    ctx.calls.length = 0;
    env.frame(16);
    const enemy = ctx.calls.filter(c => c.op === 'drawImage').at(-2).args;
    assert.equal(enemy[1], column(name), name);
    assert.deepEqual([enemy[5] + enemy[7] / 2, enemy[6] + enemy[8] / 2], [100, 50], name);
  });
});

test('a shot draws a tracer to its target, then the tracer goes away', async t => {
  const env = await boot(t);
  const sim = env.engine.sim(), { ctx } = env.elements.game;
  const tracers = () => {
    ctx.calls.length = 0;
    env.frame(16);
    return ctx.calls.filter(c => c.op === 'lineTo' && c.args[0] === 123 && c.args[1] === 45).length;
  };
  Object.assign(sim, { tick: 10, shotTick: 10, lastShotX: 123, lastShotY: 45 });
  assert.equal(tracers(), 1);
  sim.tick = 14;
  assert.equal(tracers(), 0);
});

test('one failed draw does not stop the game loop', async t => {
  const env = await boot(t);
  env.engine.start();
  const sim = env.engine.sim(), { ctx } = env.elements.game;
  ctx.drawImage = () => { throw new Error('lost context'); };
  assert.throws(() => env.frame(50), /lost context/);
  delete ctx.drawImage;
  const { tick } = sim;
  env.frame(50);
  assert.ok(sim.tick > tick);
});

test('losing window focus with a key held stops the player', { todo: 'BUG src/main.js: no blur handler, so the held key never releases' }, async t => {
  const env = await boot(t);
  env.engine.start();
  await press(env, 'd');
  await env.win.fire('blur');
  env.frame(50);
  assert.equal(env.engine.sim().px, 0);
});

test('picking up a gem plays the gem sound', { todo: 'BUG src/main.js: the gem sound exists but nothing triggers it' }, async t => {
  const env = await boot(t);
  env.engine.start();
  const sim = env.engine.sim();
  sim.gx[0] = 5; sim.galive[0] = 1;
  env.frame(50);
  assert.equal(sim.xp, 1);
  assert.ok(FakeAudioContext.instances.at(-1).tones.some(o => o.frequency.value === 880));
});

test('the game still starts when the browser has no audio', { todo: 'BUG src/main.js start(): chip.start() throws before the start overlay is hidden, and a second click does nothing' }, async t => {
  const env = await boot(t);
  delete globalThis.window.AudioContext;
  await env.elements.start.fire('click').catch(() => {});
  await env.elements.start.fire('click');
  assert.equal(env.elements.start.style.display, 'none');
});
