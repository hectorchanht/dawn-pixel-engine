import { test } from 'node:test';
import assert from 'node:assert';
import { PALETTE } from '../src/sprites.js';
import { CHROME, openGame } from './real-browser.mjs';

const options = { skip: CHROME ? false : 'no Chrome found, set CHROME_PATH', timeout: 90000 };
const topmost = selector => `!!document.elementFromPoint(160, 284)?.closest('${selector}')`;

test('real browser: the start button reveals a game that draws and runs without errors', options, async t => {
  const page = await openGame(t, '?seed=DAWN28');
  assert.equal(await page.evaluate(topmost('#start')), true);
  await page.click('#start button');
  await page.waitFor('__engine.sim().tick > 5');
  assert.equal(await page.evaluate(topmost('#game')), true);

  const count = await page.evaluate(`(async () => {
    const sim = __engine.sim();
    sim.ealive.fill(0); sim.spawnTimer = 1e9; sim.fireCd = 1e9;
    sim.ealive[0] = 1; sim.etype[0] = 0; sim.esp[0] = 0; sim.ex[0] = sim.px + 80; sim.ey[0] = sim.py;
    for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
    const ctx = document.getElementById('game').getContext('2d');
    const count = (x, hex) => {
      const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
      const { data } = ctx.getImageData((160 + x - 20) * 2, (284 - 20) * 2, 80, 80);
      let n = 0;
      for (let i = 0; i < data.length; i += 4) if (rgb.every((v, k) => data[i + k] === v)) n++;
      return n;
    };
    return { hero: count(0, '${PALETTE.J}'), slime: count(80, '${PALETTE.R}'), slimeUnderHero: count(0, '${PALETTE.R}') };
  })()`);
  assert.ok(count.hero > 1000, `hero pixels ${count.hero}`);
  assert.ok(count.slime > 800, `slime pixels ${count.slime}`);
  assert.equal(count.slimeUnderHero, 0);
  assert.deepEqual(page.errors, []);
});

test('real browser: restart after death begins a fresh run of the same generated seed', options, async t => {
  const page = await openGame(t);
  const seed = await page.evaluate('__engine.seed');
  await page.click('#start button');
  await page.waitFor('__engine.sim().tick > 5');
  await page.evaluate('window.__beforeRestart = true; __engine.sim().php = 0;');
  await page.waitFor(topmost('#over'));
  await page.click('#over button');
  await page.waitFor('!window.__beforeRestart && !!window.__engine');
  assert.deepEqual(await page.evaluate('({ seed: __engine.seed, tick: __engine.sim().tick, over: __engine.sim().over })'), { seed, tick: 0, over: false });
  assert.equal(await page.evaluate(topmost('#start')), true);
  assert.deepEqual(page.errors, []);
});
