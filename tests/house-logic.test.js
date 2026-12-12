import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROOMS, move, path, visit, allVisited } from '../house-logic.js';

test('room ids match the page', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const onPage = [...html.matchAll(/data-room="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ROOMS.map((r) => r.id), onPage);
});

test('move', () => {
  assert.equal(move('hall', 'left'), 'study');
  assert.equal(move('study', 'left'), 'study');
  assert.equal(move('study', 'up'), 'flight-deck');
  assert.equal(move('flight-deck', 'up'), 'attic');
  assert.equal(move('library', 'down'), 'workshop');
  assert.equal(move('attic', 'up'), 'attic');
  assert.equal(move('workshop', 'left'), 'workshop');
});

test('path goes by the middle stairs', () => {
  assert.deepEqual(path('study', 'schoolroom'), ['study', 'hall', 'mount-isa', 'schoolroom']);
  assert.deepEqual(path('study', 'library'), ['study', 'hall', 'library']);
  assert.deepEqual(path('hall', 'hall'), ['hall']);
  assert.deepEqual(path('attic', 'workshop'), ['attic', 'mount-isa', 'hall', 'workshop']);
});

test('visiting', () => {
  assert.equal(allVisited(new Set(ROOMS.map((r) => r.id))), true);
  assert.equal(allVisited(new Set(['hall'])), false);
  assert.equal(visit(new Set(['hall']), 'nowhere').size, 1);
  assert.equal(visit(new Set(['hall']), 'study').size, 2);
});
