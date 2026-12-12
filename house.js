// Turns the plain page into the house. If anything here fails, the plain page stays.
import { ROOMS, OUTSIDE, exits, keyTo, visit, allVisited } from './house-logic.js';
import { scene, ITEMS, VIEW } from './scenes.js';

const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const USE_MS = 350;
const SPIN_MS = 900;
const WORD = 'eudaimonia';
const EFFECTS = ['arriving', 'using', 'tapped'];
const REWARD = "You've read every room. The ghosts tip their hats.";
// Stand-in lines, to be refined. None of them states a fact about Coforma.
const EGGS = {
  tank: ['The water tank', 'Clang. The tank sounds about half full. Then, from inside, something knocks back.'],
  windmill: ['The windmill', 'The blades creak round. The story behind the name Coforma is waiting to be told up here.'],
  ghost: ['You caught a ghost', '"Have you tried turning the house off and on again?" it asks, and slips through your fingers.'],
  portrait: ['The portrait', 'The original Coforma logo, and a signature.'],
  eudaimonia: ['Eudaimonia', 'Human flourishing, the end of all our effort. Every light in the house comes on.'],
};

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
const motionButton = $('#motion');
const reward = $('#reward');
const skipLink = $('.skip-link');

let current = OUTSIDE;
let visited = new Set();
let pending = 0; // a timer for the item being used; any new choice cancels it
let opener = null; // where focus goes when the dialog closes: an egg, or the 'use' button
let taps = 0;
let typed = '';
let rewarded = false;
let windmillOn = false; // once started, the windmill keeps turning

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
    const useButton = button(ITEMS[current].action, () => useItem('use'));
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
  else el = button('', () => findEgg(hotspot.egg, el), { egg: hotspot.egg });
  el.className = 'spot';
  if (kind === 'egg') {
    // Eggs have no other button, so each one is named and reachable by keyboard.
    el.classList.add(`spot-${hotspot.egg}`);
    el.setAttribute('aria-label', label);
  } else {
    // These repeat the buttons under the picture, so keyboard and screen reader users meet each move once.
    el.title = label;
    el.tabIndex = -1;
    el.setAttribute('aria-hidden', 'true');
  }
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
  spots.replaceChildren(...hotspots.map(spotFor));
  view.classList.toggle('is-read', visited.has(current));
  view.classList.toggle('windmill-on', windmillOn);
  status.textContent = narration;
  drawControls();
}

function walk(to, { focus = true } = {}) {
  clearTimeout(pending);
  view.classList.remove(...EFFECTS);
  current = to;
  taps = 0;
  view.classList.remove('is-lit');
  draw();
  replay(view, 'arriving');
  if (focus) view.focus({ preventScroll: true });
}

function showDialog(children) {
  view.classList.remove(...EFFECTS); // a finished effect must not replay later
  dialogBody.replaceChildren(...children);
  dialogBody.querySelector('h2').id = 'room-dialog-title';
  if (!dialog.open) dialog.showModal();
}

function openRoom(id, returnTo = null) {
  clearTimeout(pending);
  opener = returnTo;
  // The signature and logo hang in the portrait, so they stay out of the room's text.
  dialog.dataset.room = id; // lets one room's page look different, such as the typed study page
  showDialog([...$(`#room-${id}`).children].filter((child) => !child.matches('.plate')).map((child) => child.cloneNode(true)));
  visited = visit(visited, id);
  view.classList.add('is-read');
  drawControls();
}

function useItem(returnTo = null) {
  clearTimeout(pending);
  const id = current;
  if (!moving()) return openRoom(id, returnTo);
  replay(view, 'using');
  pending = setTimeout(() => openRoom(id, returnTo), USE_MS);
}

function showEgg(egg) {
  delete dialog.dataset.room;
  const [heading, line] = EGGS[egg];
  const title = document.createElement('h2');
  title.textContent = heading;
  const text = document.createElement('p');
  text.textContent = line;
  const extra = egg === 'portrait' ? [$('#room-study .plate').cloneNode(true)] : [];
  showDialog([title, text, ...extra]);
}

function findEgg(egg, spot = null) {
  clearTimeout(pending);
  opener = spot;
  if (egg === 'sign') {
    taps = (taps + 1) % 3;
    replay(view, 'tapped');
    if (taps === 0) lightUp();
    else status.textContent = taps === 1 ? 'The sign buzzes.' : 'The sign buzzes louder.';
    return;
  }
  if (egg === 'windmill') {
    windmillOn = true;
    view.classList.add('windmill-on');
    if (moving()) {
      pending = setTimeout(() => showEgg(egg), SPIN_MS);
      return;
    }
  }
  showEgg(egg);
}

function lightUp() {
  clearTimeout(pending);
  view.classList.add('is-lit');
  showEgg('eudaimonia');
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

/** People get the house. The plain sections stay for machines and for when this script cannot run. */
function enterHouse() {
  document.body.dataset.mode = 'house';
  house.hidden = false;
  story.hidden = true;
  skipLink.href = '#view';
  skipLink.textContent = 'Skip to the house';
}

document.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (dialog.open || !inHouse()) return;
  if (event.key.length === 1) {
    typed = (typed + event.key.toLowerCase()).slice(-WORD.length);
    if (typed === WORD) {
      typed = '';
      opener = null;
      lightUp();
      return;
    }
  }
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
  } else if (event.key === 'Escape' && current !== OUTSIDE) {
    // One step back towards the hall, then out of the front door.
    const { back, outside, down, up } = exits(current);
    walk(back ?? outside ?? down ?? up);
  }
});

// Only the one-off effects end; the weather loops for ever.
view.addEventListener('animationend', () => view.classList.remove(...EFFECTS));
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  if (!inHouse()) return;
  const target = opener === 'use' ? $('#use') : opener;
  (target?.isConnected ? target : view).focus({ preventScroll: true });
  if (!rewarded && allVisited(visited)) {
    rewarded = true;
    view.classList.add('is-complete');
    // A short wait so the focus announcement does not talk over this one.
    setTimeout(() => { reward.textContent = REWARD; }, 150);
  }
});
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
enterHouse();
if (linked()) goAndOpen(linked());
