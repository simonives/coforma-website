import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const ROOM_IDS = ['hall', 'study', 'library', 'flight-deck', 'mount-isa', 'schoolroom', 'workshop', 'attic'];
const PAGES = ['index.html', '404.html', 'contact.html'];

test('rooms exist in reading order', () => {
  const found = [...read('index.html').matchAll(/data-room="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(found, ROOM_IDS);
});

test('head links AI files', () => {
  const html = read('index.html');
  for (const link of [
    'rel="canonical" href="https://www.coforma.com.au/"',
    'rel="llms" href="llms.txt" type="text/plain"',
    'rel="alternate" type="text/markdown" href="coforma.md"',
    'rel="sitemap" type="application/xml" href="sitemap.xml"',
  ]) assert.ok(html.includes(link), link);
});

test('content security policy', () => {
  assert.ok(read('index.html').includes(
    `content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'"`,
  ));
});

test('nothing retired', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.doesNotMatch(html, /@coforma\.com\.au|77 ?809 ?392 ?946|G-6T3MX1JJ8M|PLACEHOLDER|style=|\u2014/, page);
  }
});

test('no third-party resources', () => {
  for (const page of PAGES) {
    const html = read(page);
    const urls = [
      ...[...html.matchAll(/\ssrc="([^"]*)"/g)].map((m) => m[1]),
      ...[...html.matchAll(/<link\b[^>]*>/g)]
        .filter((m) => !m[0].includes('rel="canonical"'))
        .map((m) => /href="([^"]*)"/.exec(m[0])?.[1] ?? ''),
    ];
    for (const url of urls) assert.doesNotMatch(url, /^(https?:)?\/\//, `${page}: ${url}`);
  }
});

test('local files referenced by the page exist', () => {
  const urls = [...read('index.html').matchAll(/(?:src|href)="(?!https?:|#)([^"]+)"/g)].map((m) => m[1]);
  for (const url of urls.filter((u) => !['llms.txt', 'coforma.md', 'sitemap.xml'].includes(u))) {
    assert.doesNotThrow(() => read(url), url);
  }
});
