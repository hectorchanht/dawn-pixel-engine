import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const FIRST_BUDGET_KB = 200, TOTAL_BUDGET_KB = 300;
const files = ['index.html', ...readdirSync('src').map(f => join('src', f))];
let total = 0;
for (const f of files) {
  const gz = gzipSync(readFileSync(f)).length;
  total += gz;
  console.log(`${f} raw=${statSync(f).size} gz=${gz}`);
}
const kb = total / 1024;
console.log(`first-download total gz=${kb.toFixed(1)}KB budget=${FIRST_BUDGET_KB}KB stretch=124KB`);
if (kb > FIRST_BUDGET_KB || kb > TOTAL_BUDGET_KB) { console.error('BUDGET FAIL'); process.exit(1); }
console.log('budget: PASS');
