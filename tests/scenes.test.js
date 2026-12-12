import test from 'node:test';
import assert from 'node:assert/strict';
import { scene, ITEMS, VIEW } from '../scenes.js';
import { ROOMS, OUTSIDE, exits } from '../house-logic.js';

const ALL = [OUTSIDE, ...ROOMS.map((r) => r.id)];

test('every view draws a storm and no inline styles', () => {
  for (const id of ALL) {
    const { svg, narration } = scene(id);
    assert.ok(svg.startsWith('<svg'), id);
    assert.match(svg, /class="rain"/, id);
    assert.match(svg, /class="lightning"/, id);
    assert.doesNotMatch(svg, /style=|<style|undefined|NaN/, id);
    assert.ok(narration.length > 20, id);
  }
});

test('inside, the storm shows through a window only', () => {
  for (const { id } of ROOMS) {
    const { svg } = scene(id);
    assert.match(svg, new RegExp(`<clipPath id="window-${id}">`), id);
    assert.match(svg, new RegExp(`clip-path="url\\(#window-${id}\\)"`), id);
  }
});

test('each room has one item and the outside none', () => {
  for (const { id } of ROOMS) {
    const items = scene(id).hotspots.filter((h) => h.kind === 'item');
    assert.equal(items.length, 1, id);
    assert.equal(items[0].label, ITEMS[id].name, id);
  }
  assert.equal(scene(OUTSIDE).hotspots.filter((h) => h.kind === 'item').length, 0);
});

test('pictured doors and stairs match the map', () => {
  for (const id of ALL) {
    const pictured = scene(id).hotspots.filter((h) => h.kind === 'door' || h.kind === 'stairs').map((h) => h.to).sort();
    const { back, outside, ...ways } = exits(id);
    assert.deepEqual(pictured, Object.values(ways).sort(), id);
  }
});

test('eggs', () => {
  const eggs = (id) => scene(id).hotspots.filter((h) => h.kind === 'egg').map((h) => h.egg);
  assert.deepEqual(eggs(OUTSIDE).sort(), ['ghost', 'sign', 'tank', 'windmill']);
  assert.deepEqual(eggs('study'), ['portrait']);
  assert.ok(eggs('hall').includes('ghost'));
});

test('hotspots stay inside the picture', () => {
  for (const id of ALL) {
    for (const { label, box: [x, y, w, h] } of scene(id).hotspots) {
      assert.ok(x >= 0 && y >= 0 && x + w <= VIEW[0] && y + h <= VIEW[1], `${id}: ${label}`);
    }
  }
});
