import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROOMS, OUTSIDE, exits, keyTo, visit, allVisited } from '../house-logic.js';

test('room ids match the page', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const onPage = [...html.matchAll(/data-room="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ROOMS.map((r) => r.id), onPage);
});

test('exits', () => {
  assert.deepEqual(exits(OUTSIDE), { up: 'hall' });
  assert.deepEqual(exits('hall'), { left: 'study', right: 'library', up: 'mount-isa', down: 'workshop', outside: OUTSIDE });
  assert.deepEqual(exits('study'), { back: 'hall' });
  assert.deepEqual(exits('mount-isa'), { left: 'flight-deck', right: 'schoolroom', up: 'attic', down: 'hall' });
  assert.deepEqual(exits('schoolroom'), { back: 'mount-isa' });
  assert.deepEqual(exits('workshop'), { up: 'hall' });
  assert.deepEqual(exits('attic'), { down: 'mount-isa' });
});

test('arrow keys', () => {
  assert.equal(keyTo('hall', 'ArrowLeft'), 'study');
  assert.equal(keyTo('study', 'ArrowLeft'), 'hall');
  assert.equal(keyTo('study', 'ArrowRight'), 'hall');
  assert.equal(keyTo('hall', 'ArrowUp'), 'mount-isa');
  assert.equal(keyTo(OUTSIDE, 'ArrowUp'), 'hall');
  assert.equal(keyTo('attic', 'ArrowUp'), undefined);
  assert.equal(keyTo('hall', 'x'), undefined);
});

test('every room is reachable from outside', () => {
  const seen = new Set([OUTSIDE]);
  for (const scene of seen) for (const next of Object.values(exits(scene))) seen.add(next);
  assert.equal(seen.size, ROOMS.length + 1);
});

test('visited rooms', () => {
  let visited = visit(new Set(), 'study');
  visited = visit(visited, 'nowhere');
  assert.deepEqual([...visited], ['study']);
  assert.equal(allVisited(visited), false);
  assert.equal(allVisited(new Set(ROOMS.map((r) => r.id))), true);
});
