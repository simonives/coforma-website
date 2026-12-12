import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, readdirSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (f) => readFileSync(join(root, f), 'utf8');

// Runs the workflow's own staging commands, so the test checks what would be published.
const stage = () => {
  const block = /run: \|\n((?: {10}.*\n)+)/.exec(read('.github/workflows/deploy-pages.yml'));
  const out = mkdtempSync(join(tmpdir(), 'site-'));
  const script = block[1].replace(/^ {10}/gm, '').replaceAll('_site', out);
  execFileSync('bash', ['-euo', 'pipefail', '-c', script], { cwd: root });
  return out;
};

test('allowlist covers the site', () => {
  const out = stage();
  try {
    const referenced = ['index.html', '404.html', 'contact.html'].flatMap((page) =>
      [...read(page).matchAll(/(?:src|href)="\/?(?!https?:|#|\.\/)([^"]+)"/g)].map((m) => m[1]));
    const needed = new Set([
      ...referenced.filter(Boolean),
      ...[...read('house.js').matchAll(/from '\.\/([^']+)'/g)].map((m) => m[1]),
      ...readdirSync(join(root, 'art')).map((f) => `art/${f}`),
      'index.html', 'house.js', 'coforma.md', 'llms.txt', 'robots.txt', 'sitemap.xml', 'logo_web.png', 'favicon.png', 'CNAME',
      'band.js', 'audio/band-v1.m4a', 'audio/band-v1.mp3',
    ]);
    for (const file of needed) assert.ok(existsSync(join(out, file)), `not published: ${file}`);
    for (const file of ['tests', 'package.json', 'node_modules', 'playwright.config.js', 'README.md', '.superpowers', 'audio/README.md', 'audio/synth.py', 'audio/render.py']) {
      assert.ok(!existsSync(join(out, file)), `published: ${file}`);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('each audio file stays under 4 MB', () => {
  for (const file of ['audio/band-v1.m4a', 'audio/band-v1.mp3']) {
    assert.ok(statSync(join(root, file)).size < 4_000_000, file);
  }
});
