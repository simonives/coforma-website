import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const squash = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const SITE = 'https://www.coforma.com.au/';

test('markdown matches page', () => {
  const md = squash(read('coforma.md').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'));
  const sections = [...read('index.html').matchAll(/<section class="room"[\s\S]*?<\/section>/g)];
  assert.equal(sections.length, 8);
  for (const [section] of sections) {
    for (const [, , inner] of section.matchAll(/<(h2|p)>([\s\S]*?)<\/\1>/g)) {
      const text = squash(inner.replace(/<[^>]+>/g, ''));
      assert.ok(md.includes(text), text);
    }
  }
});

test('llms points to markdown', () => {
  const llms = read('llms.txt');
  assert.ok(llms.startsWith('# Coforma'));
  assert.ok(llms.includes(`${SITE}coforma.md`));
});

test('sitemap lists three URLs', () => {
  const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, [SITE, `${SITE}coforma.md`, `${SITE}llms.txt`]);
});

test('robots', () => {
  const robots = read('robots.txt');
  assert.ok(robots.includes('Allow: /'));
  assert.ok(robots.includes(`Sitemap: ${SITE}sitemap.xml`));
});
