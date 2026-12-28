import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const FIRST_BUDGET_KB = 200, TOTAL_BUDGET_KB = 300;
function gzKb(files) {
  let total = 0;
  for (const f of files) {
    const gz = gzipSync(readFileSync(f)).length;
    total += gz;
    console.log(`${f} raw=${statSync(f).size} gz=${gz}`);
  }
  return total / 1024;
}
const firstFiles = ['index.html', ...readdirSync('src').map(f => join('src', f))];
const firstKb = gzKb(firstFiles);
console.log(`first-download gz=${firstKb.toFixed(1)}KB budget=${FIRST_BUDGET_KB}KB stretch=124KB`);
const totalFiles = existsSync('dist')
  ? ['dist/index.html', ...readdirSync('dist/src').map(f => join('dist/src', f))]
  : firstFiles;
const totalKb = totalFiles === firstFiles ? firstKb : gzKb(totalFiles);
console.log(`total shipped gz=${totalKb.toFixed(1)}KB budget=${TOTAL_BUDGET_KB}KB`);
if (firstKb > FIRST_BUDGET_KB || totalKb > TOTAL_BUDGET_KB) { console.error('BUDGET FAIL'); process.exit(1); }
console.log('budget: PASS');
