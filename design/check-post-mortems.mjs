// Check the static case studies and their site integrations without dependencies.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../public/', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const page = read('post-mortems/index.html');
for (const [anchor, project] of [
  ['texas-holdem', 'texas-holdem-poker'],
  ['churn-of-ages', 'churn-of-ages']
]) {
  assert.match(page, new RegExp('id="' + anchor + '"'));
  assert.ok(page.includes('href="#' + anchor + '"'));
  assert.ok(page.includes('href="/projects/' + project + '/"'));
  const writeup = read('projects/' + project + '/index.html');
  assert.ok(writeup.includes('href="/post-mortems/#' + anchor + '"'));
  assert.ok(writeup.includes('id="post-mortem"'));
}
assert.ok(read('cmdk.js').includes("'/post-mortems/'"));
assert.ok(read('sitemap.xml').includes('https://sanathupadhya.com/post-mortems/'));
assert.ok(read('xray/pages.js').includes("'/post-mortems/'"));
assert.ok(read('readme/index.html').includes('href="/post-mortems/"'));
assert.ok(!page.includes('class="pm-placeholder"'), 'A placeholder is left on the page');
assert.ok(page.includes('<ol class="pm-timeline">'));
assert.ok(page.includes('<figcaption>'));
for (const [, path] of page.matchAll(/(?:href|src)="(\/(?!\/)[^"#]*)"/g)) {
  const local = resolve(fileURLToPath(root), '.' + path, ...(path.endsWith('/') ? ['index.html'] : []));
  assert.ok(existsSync(local), 'Missing local resource: ' + path);
}
console.log('Post-mortem page and integrations OK.');
