// The house: floor 0 is the cellar, floor 3 the attic; column 1 holds the stairs.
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

const STAIRS = 1;
const byId = (id) => ROOMS.find((r) => r.id === id);
const at = (floor, col) => ROOMS.find((r) => r.floor === floor && r.col === col);

export function move(id, dir) {
  const { floor, col } = byId(id);
  if (dir === 'left' || dir === 'right') {
    return at(floor, col + (dir === 'left' ? -1 : 1))?.id ?? id;
  }
  const next = floor + (dir === 'up' ? 1 : -1);
  return (at(next, col) ?? at(next, STAIRS))?.id ?? id;
}

export function path(from, to) {
  const start = byId(from);
  const end = byId(to);
  const walked = [from];
  let { floor, col } = start;
  const step = () => walked.push(at(floor, col).id);
  const across = (target) => {
    while (col !== target) { col += Math.sign(target - col); step(); }
  };
  if (floor !== end.floor) {
    across(STAIRS);
    while (floor !== end.floor) { floor += Math.sign(end.floor - floor); step(); }
  }
  across(end.col);
  return walked;
}

export const visit = (visited, id) => (byId(id) ? new Set(visited).add(id) : new Set(visited));

export const allVisited = (visited) => ROOMS.every((r) => visited.has(r.id));
