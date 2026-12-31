// Writes the rendered page into dist so it can be read without JavaScript. Every address gets a file
// with its own description and preview text, so /about works on a plain static host.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { updateDelhiSky, pages, render } from '../dist-ssr/entry-server.js';

const dist = new URL('../dist/', import.meta.url);
const shell = (await readFile(new URL('index.html', dist), 'utf8')).replace(
  '</head>',
  () => `<script>(${updateDelhiSky})(Date.now())</script></head>`,
);
if (!shell.includes('<!--app-->')) throw new Error('dist/index.html has no <!--app--> marker');

const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const swap = (text, pattern, value) => {
  if (!pattern.test(text)) throw new Error(`index.html is missing ${pattern}`);
  return text.replace(pattern, (_, before, after) => before + value + after);
};

for (const page of pages) {
  const html = shell.replace('<!--app-->', () => render(page.target));
  const description = escape(page.description);
  let out = swap(html, /(<meta name="description" content=")[^"]*(")/, description);
  out = swap(out, /(<meta property="og:description" content=")[^"]*(")/, description);
  out = swap(out, /(<meta property="og:url" content="https:\/\/www\.nishantraj\.me)[^"]*(")/, page.path);
  if (page.title) {
    const title = escape(page.title);
    out = swap(out, /(<title>)[^<]*(<\/title>)/, title);
    out = swap(out, /(<meta property="og:title" content=")[^"]*(")/, title);
    out = swap(out, /(<meta name="twitter:title" content=")[^"]*(")/, title);
  }
  const folder = new URL(`.${page.path === '/' ? '/' : `${page.path}/`}`, dist);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL('index.html', folder), out);
}
await rm(new URL('../dist-ssr', import.meta.url), { recursive: true });
console.log(`prerendered ${pages.length} pages`);
