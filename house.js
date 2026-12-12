// Turns the plain page into the house. If anything here fails, the plain page stays.
import { ROOMS, move, path, visit, allVisited } from './house-logic.js';

const STEP_MS = 150;
const DIRECTIONS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };

const story = document.getElementById('story');
const house = document.getElementById('house');
const dialog = document.getElementById('room-dialog');
const dialogBody = dialog.querySelector('.dialog-body');
const toggle = document.getElementById('plain-toggle');
const skipLink = document.querySelector('.skip-link');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const section = (id) => document.getElementById(`room-${id}`);

const buttons = new Map();
let at = 'hall';
let visited = new Set();
let walk = 0; // bumped on every new choice, which cancels the walk in progress
let rewardPending = false;

const span = (className, text = '') => {
  const el = document.createElement('span');
  el.className = className;
  el.textContent = text;
  return el;
};

const character = span('character');
character.id = 'character';
character.setAttribute('aria-hidden', 'true');

function place(id) {
  at = id;
  character.dataset.at = id;
  buttons.get(id).append(character);
}

function markVisited(id) {
  const wasComplete = allVisited(visited);
  if (!visited.has(id)) {
    buttons.get(id).classList.add('is-visited');
    buttons.get(id).append(' ', span('visit-mark', 'visited'));
  }
  visited = visit(visited, id);
  if (!wasComplete && allVisited(visited)) document.dispatchEvent(new CustomEvent('house:complete'));
}

function open(id) {
  walk++;
  dialogBody.replaceChildren(...[...section(id).children].map((child) => child.cloneNode(true)));
  dialogBody.querySelector('h2').id = 'room-dialog-title';
  if (!dialog.open) dialog.showModal();
  markVisited(id);
}

function go(id) {
  const token = ++walk;
  const route = path(at, id).slice(1);
  if (reducedMotion.matches || route.length === 0) {
    place(id);
    open(id);
    return;
  }
  const step = () => {
    if (token !== walk) return;
    if (route.length === 0) {
      open(id);
      return;
    }
    place(route.shift());
    setTimeout(step, STEP_MS);
  };
  step();
}

function setMode(mode) {
  const inHouse = mode === 'house';
  walk++;
  document.body.dataset.mode = mode;
  house.hidden = !inHouse;
  stillButton.hidden = !inHouse;
  reward.hidden = !inHouse;
  story.hidden = inHouse;
  skipLink.href = inHouse ? '#house' : '#story';
  skipLink.textContent = inHouse ? 'Skip to the house' : 'Skip to the story';
  toggle.textContent = inHouse ? 'Read it as a plain page' : 'Back to the house';
}

const stillButton = document.getElementById('still-ghosts');
const reward = document.getElementById('reward');

const picture = (name, width, height) => {
  const img = document.createElement('img');
  img.src = `art/${name}.svg`;
  img.alt = '';
  img.width = width;
  img.height = height;
  return img;
};

// The roof sits above the attic; the mortarboard waits there until every room is seen.
const roof = span('roof');
roof.setAttribute('aria-hidden', 'true');
const mortarboard = picture('mortarboard', 48, 36);
mortarboard.id = 'mortarboard';
mortarboard.hidden = true;
roof.append(mortarboard);
house.append(roof);

// Ghosts haunt the empty corners of the grid, so they never cover a room.
for (const corner of ['west', 'east', 'cellar']) {
  const ghost = span(`ghost ghost-${corner}`);
  ghost.setAttribute('aria-hidden', 'true');
  house.append(ghost);
}

document.addEventListener('house:complete', () => {
  rewardPending = true; // announced after the dialog closes, while the page can be heard
  mortarboard.hidden = false;
  house.classList.add('is-complete');
});

stillButton.addEventListener('click', () => {
  const still = stillButton.getAttribute('aria-pressed') !== 'true';
  stillButton.setAttribute('aria-pressed', String(still));
  house.classList.toggle('is-still', still);
});

for (const { id } of ROOMS) {
  const [name, subtitle] = section(id).querySelector('h2').textContent.split(': ');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'room-button';
  button.dataset.roomButton = id;
  button.append(span('room-name', name));
  if (subtitle) button.append(' ', span('room-subtitle', subtitle));
  button.addEventListener('click', () => go(id));
  buttons.set(id, button);
  house.append(button);
}

document.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (dialog.open || document.body.dataset.mode !== 'house') return;
  const focused = document.activeElement;
  if (focused !== document.body && !house.contains(focused)) return;
  const direction = DIRECTIONS[event.key];
  if (direction) {
    event.preventDefault();
    walk++;
    place(move(focused.dataset.roomButton ?? at, direction));
    buttons.get(at).focus();
  } else if ((event.key === 'Enter' || event.key === ' ') && (focused === document.body || focused === house)) {
    event.preventDefault();
    open(at);
  }
});

dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  if (document.body.dataset.mode === 'house') buttons.get(at).focus();
  if (rewardPending) {
    rewardPending = false;
    // A short wait so the focus announcement does not talk over this one.
    setTimeout(() => { reward.textContent = "You've seen every room. The ghosts tip their hats."; }, 150);
  }
});
toggle.addEventListener('click', () => setMode(document.body.dataset.mode === 'house' ? 'plain' : 'house'));

place(at);
setMode('house');
toggle.hidden = false;

const linked = ROOMS.find((room) => location.hash === `#room-${room.id}`);
if (linked) {
  place(linked.id);
  open(linked.id);
}
