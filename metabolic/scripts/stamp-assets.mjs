// Cache busting for the static page. Run: node scripts/stamp-assets.mjs   (add --check to only test)
// Hashes css/, js/ and data/ (ignoring the stamps themselves) and writes ?v=<hash> on the stylesheet and script links
// in index.html and on the module imports in js/. Data requests reuse the ?v= of the module that makes them.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const STAMP = /\?v=[0-9a-f]{8}/g;
const files = d => readdirSync(new URL(d, root)).filter(f => /\.(css|js|json)$/.test(f)).sort().map(f => d + f);
const hash = createHash('sha256');
for (const f of [...files('css/'), ...files('js/'), ...files('data/')]) hash.update(f).update(readFileSync(new URL(f, root), 'utf8').replace(STAMP, ''));
const v = hash.digest('hex').slice(0, 8);
const targets = [
  ['index.html', /((?:css\/(?:tokens|app)\.css|js\/app\.js))(\?v=[0-9a-f]{8})?(?=")/g],
  ['js/app.js', /(\.\/(?:i18n|diagram)\.js)(\?v=[0-9a-f]{8})?(?=')/g],
  ['js/diagram.js', /(\.\/i18n\.js)(\?v=[0-9a-f]{8})?(?=')/g],
];
let stale = 0;
for (const [f, re] of targets) {
  const old = readFileSync(new URL(f, root), 'utf8'), next = old.replace(re, `$1?v=${v}`);
  if (next !== old) { stale++; if (!process.argv.includes('--check')) writeFileSync(new URL(f, root), next); }
}
if (process.argv.includes('--check')) { console.log(stale ? `asset stamps are stale: run node scripts/stamp-assets.mjs` : `asset stamps current (${v})`); process.exit(stale ? 1 : 0); }
console.log(`stamped ${stale} file(s) with v=${v}`);
