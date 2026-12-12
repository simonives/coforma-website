// The house: floor 0 is the cellar, floor 3 the attic; column 1 is the hall and stairs.
const room = (id, floor, col) => Object.freeze({ id, floor, col });

export const ROOMS = Object.freeze([
  room('hall', 1, 1),
  room('study', 1, 0),
  room('library', 1, 2),
  room('flight-deck', 2, 0),
  room('mount-isa', 2, 1),
  room('schoolroom', 2, 2),
  room('workshop', 0, 1),
  room('attic', 3, 1),
]);

export const OUTSIDE = 'outside';

const STAIRS = 1;
const byId = (id) => ROOMS.find((r) => r.id === id);
const at = (floor, col) => ROOMS.find((r) => r.floor === floor && r.col === col);
const middle = (floor) => at(floor, STAIRS)?.id;

/** Where a visitor can go from a view. Keys that lead nowhere are left out. */
export function exits(scene) {
  if (scene === OUTSIDE) return { up: 'hall' };
  const { floor, col } = byId(scene);
  if (col !== STAIRS) return { back: middle(floor) };
  const found = {
    left: at(floor, 0)?.id,
    right: at(floor, 2)?.id,
    up: middle(floor + 1),
    down: middle(floor - 1),
    outside: scene === 'hall' ? OUTSIDE : undefined,
  };
  return Object.fromEntries(Object.entries(found).filter(([, to]) => to));
}

export function keyTo(scene, key) {
  const to = exits(scene);
  return { ArrowLeft: to.left ?? to.back, ArrowRight: to.right ?? to.back, ArrowUp: to.up, ArrowDown: to.down }[key];
}

export const visit = (visited, id) => (byId(id) ? new Set(visited).add(id) : new Set(visited));

export const allVisited = (visited) => ROOMS.every((r) => visited.has(r.id));
