import { test } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';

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

test('the game ships no binary assets', () => {
  const files = readdirSync('src', { recursive: true, withFileTypes: true }).filter(f => f.isFile());
  assert.deepEqual(files.map(f => f.name).filter(name => extname(name) !== '.js'), []);
  const html = readFileSync('index.html', 'utf8');
  assert.deepEqual([...html.matchAll(/\bsrc="([^"]+)"/g)].map(m => m[1]), ['src/main.js']);
  for (const text of [html, ...files.map(f => readFileSync(join(f.parentPath, f.name), 'utf8'))]) {
    assert.doesNotMatch(text, /data:(image|audio|font|video)\/|url\(/);
  }
});

test('lint-hot rejects the other common allocators and Date.now', { todo: 'BUG tools/lint-hot.mjs: BANNED has no rule for these' }, t => {
  const lines = ['x = [1, 2];', 'x = a.slice();', 'x = a.concat(b);', 'x = Array.from(a);', 'x = new Float32Array(9);', 'f(function () {});', 'x = Date.now();'];
  const missed = lines.filter(line => lint(t, `export function step(a, b) {\n  ${line}\n}\n`).status === 0);
  assert.deepEqual(missed, []);
});

test('lint-hot checks hot files in subfolders', { todo: 'BUG tools/lint-hot.mjs: readdirSync is not recursive, so nested .hot files pass unchecked' }, t => {
  assert.equal(lint(t, 'x.push(1);\n', 'world/a.hot.js').status, 1);
});
