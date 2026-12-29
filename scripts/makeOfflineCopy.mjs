/*
 * The last step of `npm run build`. It lists every file the site is made of and writes
 * `dist/sw.js`, so a phone can keep a complete copy. The code is in `src/offline/`.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const dist = join(root, 'dist');
/** The page is written into `sw.js` itself, and the others are never asked for. */
const LEFT_OUT = ['index.html', 'metadata.json', 'sw.js'];

const files = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(dist, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((path) => !LEFT_OUT.includes(path))
  .sort();
const page = readFileSync(join(dist, 'index.html'), 'utf8');
const code = readFileSync(join(root, 'src/offline/serviceWorker.js'), 'utf8');

// Any change to the site gives it a new version, and that's how phones notice an update.
const hash = createHash('sha256').update(page).update(code);
let size = 0;
for (const path of files) {
  const content = readFileSync(join(dist, path));
  hash.update(path).update(content);
  size += content.length;
}
const version = hash.digest('hex').slice(0, 12);

const copy = { version, page, files: files.map((path) => `/${encodeURI(path)}`) };
writeFileSync(join(dist, 'sw.js'), `const COPY = ${JSON.stringify(copy)};\n${code}`);
console.log(`Offline copy ${version}: ${files.length} files, ${(size / 1e6).toFixed(1)} MB`);
