// Turns the plain page into the house. If anything here fails, the plain page stays.
import { ROOMS, OUTSIDE, exits, keyTo, visit, allVisited } from './house-logic.js';
import { scene, ITEMS, VIEW } from './scenes.js';

const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const USE_MS = 350;

const $ = (selector) => document.querySelector(selector);
const story = $('#story');
const house = $('#house');
const view = $('#view');
const picture = $('#picture');
const spots = $('#spots');
const status = $('#status');
const controls = $('#controls');
const jump = $('#jump');
const dialog = $('#room-dialog');
const dialogBody = dialog.querySelector('.dialog-body');
const plainToggle = $('#plain-toggle');
const motionButton = $('#motion');
const reward = $('#reward');
const skipLink = $('.skip-link');

let current = OUTSIDE;
let visited = new Set();
let pending = 0; // a timer for the item being used; any new choice cancels it

const name = (id) => $(`#room-${id} h2`).textContent.split(': ')[0];
const inHouse = () => document.body.dataset.mode === 'house';
const moving = () => document.body.dataset.motion === 'on';

const button = (label, onClick, data = {}) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = label;
  Object.assign(el.dataset, data);
  el.addEventListener('click', onClick);
  return el;
};

const replay = (el, className) => {
  el.classList.remove(className);
  void el.offsetWidth; // restarts the animation
  el.classList.add(className);
};

function moveLabel(way, to) {
  if (current === OUTSIDE) return 'Go up the stairs';
  if (way === 'left') return `Left door: ${name(to)}`;
  if (way === 'right') return `Right door: ${name(to)}`;
  if (way === 'back') return to === 'hall' ? 'Back to the hall' : 'Back to the landing';
  if (way === 'outside') return 'Go outside';
  if (way === 'up') return 'Upstairs';
  return current === 'hall' ? 'Under the house' : 'Downstairs';
}

function drawControls() {
  const moves = Object.entries(exits(current)).map(([way, to]) => {
    const el = button(moveLabel(way, to), () => walk(to), { go: to });
    if (visited.has(to)) {
      const mark = document.createElement('span');
      mark.className = 'read-mark';
      mark.textContent = ' (read)';
      el.append(mark);
    }
    return el;
  });
  if (current !== OUTSIDE) {
    const useButton = button(ITEMS[current].action, () => useItem());
    useButton.id = 'use';
    moves.push(useButton);
  }
  controls.replaceChildren(...moves);
}

function spotFor(hotspot) {
  const { kind, to, label, box: [x, y, w, h] } = hotspot;
  let el;
  if (kind === 'door' || kind === 'stairs') el = button('', () => walk(to), { spot: `${kind}:${to}` });
  else if (kind === 'item') el = button('', () => useItem(), { spot: 'item' });
  else return null;
  el.className = 'spot';
  el.title = label;
  // These repeat the buttons under the picture, so keyboard and screen reader users meet each move once.
  el.tabIndex = -1;
  el.setAttribute('aria-hidden', 'true');
  el.style.left = `${((x + w / 2) / VIEW[0]) * 100}%`;
  el.style.top = `${((y + h / 2) / VIEW[1]) * 100}%`;
  el.style.width = `max(44px, ${(w / VIEW[0]) * 100}%)`;
  el.style.height = `max(44px, ${(h / VIEW[1]) * 100}%)`;
  return el;
}

function draw() {
  const { svg, hotspots, narration } = scene(current);
  house.dataset.scene = current;
  picture.innerHTML = svg; // our own drawing from scenes.js, never outside text
  spots.replaceChildren(...hotspots.map(spotFor).filter(Boolean));
  view.classList.toggle('is-read', visited.has(current));
  status.textContent = narration;
  drawControls();
}

function walk(to, { focus = true } = {}) {
  clearTimeout(pending);
  current = to;
  draw();
  replay(view, 'arriving');
  if (focus) view.focus({ preventScroll: true });
}

function showDialog(children) {
  dialogBody.replaceChildren(...children);
  dialogBody.querySelector('h2').id = 'room-dialog-title';
  if (!dialog.open) dialog.showModal();
}

function openRoom(id) {
  clearTimeout(pending);
  showDialog([...$(`#room-${id}`).children].map((child) => child.cloneNode(true)));
  visited = visit(visited, id);
  view.classList.add('is-read');
  drawControls();
}

function useItem() {
  clearTimeout(pending);
  const id = current;
  if (!moving()) return openRoom(id);
  replay(view, 'using');
  pending = setTimeout(() => openRoom(id), USE_MS);
}

/** Links and the jump menu: stand in the room and read it in one step. */
function goAndOpen(id) {
  walk(id, { focus: false });
  openRoom(id);
}

function setMotion(on) {
  document.body.dataset.motion = on ? 'on' : 'off';
  motionButton.textContent = on ? 'Still the house' : 'Wake the house';
}

function setMode(mode) {
  clearTimeout(pending);
  document.body.dataset.mode = mode;
  house.hidden = !inHouse();
  motionButton.hidden = !inHouse();
  reward.hidden = !inHouse();
  story.hidden = inHouse();
  skipLink.href = inHouse() ? '#view' : '#story';
  skipLink.textContent = inHouse() ? 'Skip to the house' : 'Skip to the story';
  plainToggle.textContent = inHouse() ? 'Read it as a plain page' : 'Back to the house';
}

document.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (dialog.open || !inHouse()) return;
  const focused = document.activeElement;
  if (focused !== document.body && !house.contains(focused)) return;
  if (KEYS.includes(event.key)) {
    event.preventDefault();
    const to = keyTo(current, event.key);
    if (to) walk(to);
  } else if (event.key === 'Enter' && (focused === document.body || focused === view)) {
    event.preventDefault();
    if (current === OUTSIDE) walk('hall');
    else useItem();
  } else if (event.key === 'Escape') {
    const { back, outside } = exits(current);
    const to = back ?? outside;
    if (to) walk(to);
  }
});

dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => { if (inHouse()) view.focus({ preventScroll: true }); });
plainToggle.addEventListener('click', () => setMode(inHouse() ? 'plain' : 'house'));
motionButton.addEventListener('click', () => setMotion(!moving()));

$('#jump-list').append(...ROOMS.map(({ id }) => button(name(id), () => {
  jump.open = false;
  goAndOpen(id);
}, { jump: id })));

const linked = () => ROOMS.find((room) => location.hash === `#room-${room.id}`)?.id;
window.addEventListener('hashchange', () => {
  const id = linked();
  if (id && inHouse()) goAndOpen(id);
});

setMotion(!matchMedia('(prefers-reduced-motion: reduce)').matches);
draw();
setMode('house');
plainToggle.hidden = false;
if (linked()) goAndOpen(linked());
