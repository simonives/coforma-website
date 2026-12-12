import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const squash = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const SITE = 'https://www.coforma.com.au/';

// The page tells the story in rooms; coforma.md is the factual record. They are
// worded differently on purpose, so hold them to the same facts.
const FACTS = [
  '2011', '2021', 'Simon Ives', 'Heather', 'eudaimonia', 'Aristotle', 'Stoics',
  'Virgin Australia', 'UNIFY', 'ASIF', 'North West Queensland', 'SKILLED Group',
  'Young People Ahead', 'https://www.youngpeopleahead.com.au', 'https://simonives.com',
];

test('markdown and page state the same facts', () => {
  const md = squash(read('coforma.md'));
  const sections = [...read('index.html').matchAll(/<section class="room"[\s\S]*?<\/section>/g)];
  assert.equal(sections.length, 8);
  const page = squash(sections.map(([section]) => section).join(' '));
  for (const fact of FACTS) {
    assert.ok(md.includes(fact), `coforma.md is missing: ${fact}`);
    assert.ok(page.includes(fact), `index.html is missing: ${fact}`);
  }
});

test('structured data agrees with the record', () => {
  const [, json] = read('index.html').match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const data = JSON.parse(json);
  const md = read('coforma.md');
  assert.equal(data.url, SITE);
  for (const value of [data.name, data.slogan, data.foundingDate, data.dissolutionDate]) {
    assert.ok(md.includes(value), value);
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
