import { lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const source = resolve(import.meta.dirname, '../dist-public');
const target = resolve(import.meta.dirname, '../dist-preview');
rmSync(target, { recursive: true, force: true });

function asset(name: string) {
  const path = join(source, name);
  if (!lstatSync(path).isFile()) throw new Error('Expected a preview file: ' + name);
  return readFileSync(path);
}

for (const dir of ['', 'fonts', 'demo']) {
  if (!lstatSync(join(source, dir)).isDirectory()) throw new Error('Invalid asset directory: ' + dir);
}

const html = asset('index.html').toString();
if ((process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) ||
    /href\s*=\s*["']\/(?:login|signup)\b/i.test(html) ||
    !/href=["']\/demo\/["']/.test(html)) {
  throw new Error('Preview requires a demo-only build without Supabase credentials');
}

// The static home has no islands. Exclude the application bootstrap, its
// preload hints and the account-only stylesheet from the preview.
const home = html
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
  .replace(/<link\b[^>]*rel=["']modulepreload["'][^>]*>/gi, '')
  .replace(/<link\b[^>]*href=["']\/assets\/open-view-transition-[\da-f]+\.css["'][^>]*>/gi, '');
if (/\/client\/|\/assets\/|<script\b/i.test(home)) throw new Error('Unexpected home dependencies');
const css = asset('workspace.css').toString().replace(/@import url\(['"]\/account\.css['"]\);/, '');

const files = new Map<string, string | Buffer>([['index.html', home], ['workspace.css', css]]);
files.set('.assetsignore', '**/.DS_Store\n.DS_Store\n');
for (const name of [
  'mark.svg', 'dunes.svg',
  'fonts/instrument-italic.woff2', 'fonts/instrument-LICENSE.txt',
  'fonts/inter.woff2', 'fonts/inter-LICENSE.txt',
  'demo/index.html', 'demo/dashboard.css', 'demo/dashboard.js',
  'demo/studio.css', 'demo/studio.js',
  'demo/notes.html', 'demo/notes.css', 'demo/notes.js',
]) files.set(name, asset(name));

for (const [name, data] of files) {
  const path = join(target, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}
console.log('Demo preview ready:', files.size, 'files');
