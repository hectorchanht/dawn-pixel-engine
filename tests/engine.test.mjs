import { test } from 'node:test';
import assert from 'node:assert';
import { replayHash } from '../src/sim.hot.js';
import { runBot } from '../tools/bot.mjs';
import { execSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const input = t => ({ x: Math.cos(t / 90), y: Math.sin(t / 90) });

test('same seed twice = identical hash', () => {
  const a = replayHash('DAWN28', 3600, input);
  const b = replayHash('DAWN28', 3600, input);
  assert.equal(a.hash, b.hash);
  assert.equal(a.kills, b.kills);
});

test('different seed differs', () => {
  assert.notEqual(replayHash('DAWN28', 3600, input).hash, replayHash('OTHER9', 3600, input).hash);
});

test('bot survives and levels (balance smoke)', () => {
  const r = runBot('DAWN28', 90);
  assert.ok(r.survivedSec >= 45, `survived ${r.survivedSec}s`);
  assert.ok(r.level >= 3, `level ${r.level}`);
  assert.ok(r.kills > 20, `kills ${r.kills}`);
});

test('lint-hot catches allocation fixture', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hot-'));
  writeFileSync(join(dir, 'bad.hot.js'), 'export function step(s){ const v = [1,2]; s.x.push(v); return Math.random(); }\n');
  assert.throws(() => execSync(`node tools/lint-hot.mjs ${dir}`, { stdio: 'pipe' }));
});

test('lint-hot passes real src', () => {
  execSync('node tools/lint-hot.mjs src', { stdio: 'pipe' });
});

test('budget gate passes and reports KB', () => {
  const out = execSync('node tools/budget.mjs', { encoding: 'utf8' });
  assert.match(out, /budget: PASS/);
});
