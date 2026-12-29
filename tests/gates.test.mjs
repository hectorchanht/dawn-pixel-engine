import { test } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const LINT = resolve('tools/lint-hot.mjs'), BUDGET = resolve('tools/budget.mjs');

function run(t, tool, files, args = []) {
  const dir = mkdtempSync(join(tmpdir(), 'gate-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), content);
  }
  return spawnSync(process.execPath, [tool, ...args], { cwd: dir, encoding: 'utf8' });
}
const lint = (t, source, name = 'a.hot.js') => run(t, LINT, { [name]: source }, ['.']);

test('lint-hot rejects each banned pattern on its own', t => {
  const cases = {
    'new allocation': 'x = new Map();',
    'push may': 's.list.push(1);',
    'spread allocates': 'f(...args);',
    'closure allocation': 'const f = v => v;',
    'Math.random': 'x = Math.random();',
    'comments banned': 'x = 1; // why',
  };
  for (const [why, line] of Object.entries(cases)) {
    const r = lint(t, `export function step(s) {\n  ${line}\n}\n`);
    assert.equal(r.status, 1, why);
    assert.match(r.stderr, new RegExp(`a\\.hot\\.js:2 ${why}`));
  }
});

test('lint-hot allows allocation inside create* but checks code after it', t => {
  const create = 'export function createX() {\n  const a = new Map();\n  if (a) {\n    a.list.push(1);\n  }\n  return a;\n}\n';
  assert.equal(lint(t, create).status, 0);
  const r = lint(t, `${create}export function step(s) {\n  s.push(1);\n}\n`);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /a\.hot\.js:9 push/);
});

test('lint-hot ignores files that are not hot', t => {
  assert.equal(lint(t, 'x.push(Math.random());\n', 'a.js').status, 0);
});

test('budget fails when the first download is over 200KB', t => {
  const r = run(t, BUDGET, { 'index.html': 'x', 'src/a.js': randomBytes(210 * 1024) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /BUDGET FAIL/);
});

test('budget fails when dist is over 300KB even if src is small', t => {
  const small = { 'index.html': 'x', 'src/a.js': 'y', 'dist/index.html': 'x' };
  assert.equal(run(t, BUDGET, { ...small, 'dist/src/a.js': 'y' }).status, 0);
  const r = run(t, BUDGET, { ...small, 'dist/src/a.js': randomBytes(310 * 1024) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /BUDGET FAIL/);
});
