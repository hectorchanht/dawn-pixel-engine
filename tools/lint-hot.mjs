import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] || 'src';
const BANNED = [
  { re: /\bnew\s+(?!Float32Array|Uint8Array)/, why: 'new allocation in hot path' },
  { re: /\.push\(/, why: 'push may reallocate in hot path' },
  { re: /\.\.\./, why: 'spread allocates in hot path' },
  { re: /=>/, why: 'closure allocation in hot path' },
  { re: /Math\.random/, why: 'Math.random breaks determinism; use seeded streams' },
  { re: /\/\/|\/\*/, why: 'comments banned in product code; rename or add a test' },
];
let failed = false;
for (const f of readdirSync(dir)) {
  if (!f.includes('.hot.')) continue;
  const lines = readFileSync(join(dir, f), 'utf8').split('\n');
  let inCreate = false, depth = 0;
  lines.forEach((line, i) => {
    if (/export function create/.test(line)) inCreate = true;
    if (inCreate) { depth += (line.match(/{/g) || []).length - (line.match(/}/g) || []).length; if (depth <= 0 && i > 0) inCreate = false; }
    if (inCreate) return;
    for (const b of BANNED) {
      if (b.re.test(line)) { console.error(`${f}:${i + 1} ${b.why}: ${line.trim()}`); failed = true; }
    }
  });
}
if (failed) process.exit(1);
console.log('lint-hot: PASS (no allocation / Math.random / comments in .hot files outside create*)');
