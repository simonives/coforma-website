// Draws each view of the house as SVG, with the boxes a visitor can use. No page access here.
// The page's security policy forbids inline styles, so colour and shape are SVG attributes.
import { OUTSIDE, exits } from './house-logic.js';

export const VIEW = [680, 440];

const C = { void: '#06070B', sky: '#0B1030', violet: '#BD93F9', cyan: '#8BE9FD', green: '#50FA7B', amber: '#FFB86C', pink: '#FF79C6', white: '#F0F6F2' };

export const ITEMS = Object.freeze({
  hall: { name: 'Guest book', action: 'Open the book' },
  study: { name: 'Typewriter', action: 'Read the page' },
  library: { name: 'Glowing book', action: 'Take it down' },
  'flight-deck': { name: 'Model aeroplane', action: 'Spin the propeller' },
  'mount-isa': { name: "Miner's lamp", action: 'Light the lamp' },
  schoolroom: { name: 'Blackboard', action: 'Wipe off the dust' },
  workshop: { name: 'Toolbox', action: 'Open the lid' },
  attic: { name: 'Travel trunk', action: 'Undo the latches' },
});

const NARRATION = {
  [OUTSIDE]: 'Rain drums on an old Queenslander. A ghost is out in the storm.',
  hall: 'You are in the front hall. A guest book waits on the hall stand.',
  study: 'You are in the study. Someone left a page in the old typewriter.',
  library: 'You are in the library. One book on the shelf is glowing.',
  'flight-deck': 'You are in the flight deck. A model aeroplane sits on the table.',
  'mount-isa': "You are on the landing, in the Mount Isa room. A miner's lamp stands here.",
  schoolroom: 'You are in the schoolroom. The blackboard is thick with dust.',
  workshop: 'You are under the house, in the workshop. A toolbox sits on the dirt floor.',
  attic: 'You are in the attic. A travel trunk rests under the roof.',
};

const NAMES = { hall: 'Front Hall', study: 'Study', library: 'Library', 'flight-deck': 'Flight Deck', 'mount-isa': 'Mount Isa Room', schoolroom: 'Schoolroom', workshop: 'Workshop', attic: 'Attic' };

const lines = (d, stroke = C.violet, width = 2, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const solid = (d, fill) => `<path d="${d}" fill="${fill}"/>`;

// One tile of rain is repeated down the picture, so sliding it one tile height loops without a seam.
const RAIN_TILE = 110;
const rain = ([x, y, w, h] = [0, 0, 680, 440], drops = 40, opacity = 0.4) => {
  let d = '';
  for (let tile = -1; tile * RAIN_TILE < h; tile++) {
    for (let i = 0; i < drops; i++) d += `M${x + ((i * 97) % w)} ${y + tile * RAIN_TILE + ((i * 53) % RAIN_TILE)} l-4 14 `;
  }
  return `<g class="rain">${lines(d, C.white, 1.5, `opacity="${opacity}"`)}</g>`;
};

const lightning = (bolt, [x, y, w, h]) =>
  `<g class="lightning"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.white}" opacity="0.14"/>${lines(bolt, C.white, 3)}</g>`;

const ghostShape = (x, y) =>
  `<g class="drift">${solid(`M${x} ${y + 32} V${y + 12} Q${x + 14} ${y - 6} ${x + 28} ${y + 12} V${y + 32} L${x + 21} ${y + 26} L${x + 14} ${y + 32} L${x + 7} ${y + 26} Z`, C.white)}`
  + `<circle cx="${x + 9}" cy="${y + 13}" r="2.5" fill="${C.void}"/><circle cx="${x + 19}" cy="${y + 13}" r="2.5" fill="${C.void}"/></g>`;

const svg = (body) => `<svg viewBox="0 0 ${VIEW.join(' ')}" aria-hidden="true" focusable="false"><rect width="680" height="440" fill="${C.void}"/>${body}</svg>`;

function outside() {
  const windows = [156, 222, 424, 494].map((x) => solid(`M${x} 248 h34 v30 h-34 Z`, C.amber)).join('');
  const body = [
    lines('M620 130 Q588 148 604 180 Q616 198 640 194 Q612 180 614 164 Q612 144 620 130 Z', C.cyan),
    `<g class="neon">${lines('M142 30 H538 V104 H142 Z', C.pink, 9, 'opacity="0.3"')}${lines('M142 30 H538 V104 H142 Z', C.pink, 2)}`
      + `<image href="art/logo-pixel.svg" x="170" y="34" width="340" height="66"/></g>`,
    lines('M200 104 V150 M470 104 V150'),
    lines('M150 214 L232 130 L448 122 L530 214 Z M118 236 L150 214 H530 L562 236 Z'),
    lines('M232 130 L250 214 M268 129 L292 214 M304 127 L316 162 M376 125 L412 214 M410 123 L454 214'),
    `<path class="attic-light" d="M314 186 V166 L340 148 L366 166 V186 Z" fill="${C.void}" stroke="${C.violet}" stroke-width="2"/>`,
    lines('M132 236 V318 M548 236 V318 M200 236 V318 M270 236 V318 M410 236 V318 M480 236 V318'),
    lines('M132 292 H310 M370 292 H548 M150 292 V318 M168 292 V318 M186 292 V318 M218 292 V318 M236 292 V318 M254 292 V318 M290 292 V318 M390 292 V318 M428 292 V318 M446 292 V318 M464 292 V318 M498 292 V318 M516 292 V318 M532 292 V318'),
    lines('M118 318 H562 V328 H118 Z M132 328 V386 M186 328 V386 M240 328 V386 M440 328 V386 M494 328 V386 M548 328 V386 M132 328 L186 386 M186 328 L132 386 M494 328 L548 386 M548 328 L494 386'),
    lines('M314 328 L286 400 M366 328 L394 400 M309 340 H371 M304 352 H376 M300 364 H380 M295 376 H385 M290 388 H390'),
    lines('M578 318 V272 Q606 262 634 272 V318 Q606 328 578 318 M578 286 Q606 296 634 286 M578 302 Q606 312 634 302 M588 324 V386 M624 324 V386'),
    lines('M52 386 L72 188 L92 386 M58 328 H86 M64 268 H80'),
    `<g class="blades">${lines('M72 188 V150 M72 188 L104 168 M72 188 L104 214 M72 188 L40 208 M72 188 L40 166')}</g>`,
    windows,
    lines('M310 318 V248 Q340 232 370 248 V318 M340 241 V318', C.cyan, 3),
    ghostShape(225, 248), ghostShape(427, 248),
    lines('M24 400 H286 M394 400 H656', C.green),
    rain(),
    lightning('M600 0 L584 46 L598 46 L570 112', [0, 0, 680, 400]),
  ].join('');
  const egg = (name, label, box) => ({ kind: 'egg', egg: name, label, box });
  return {
    svg: svg(body),
    hotspots: [
      { kind: 'stairs', to: 'hall', label: 'Front stairs', box: [288, 240, 104, 150] },
      egg('sign', 'Neon sign', [142, 30, 396, 74]),
      egg('tank', 'Water tank', [574, 264, 64, 122]),
      egg('windmill', 'Windmill', [38, 150, 70, 100]),
      egg('ghost', 'Ghost', [566, 40, 52, 58]),
    ],
  };
}

// Items are drawn in a box 128 wide and 72 tall.
const ITEM_ART = {
  hall: 'M8 20 Q36 6 64 20 Q92 6 120 20 V62 Q92 50 64 62 Q36 50 8 62 Z M64 20 V62 M20 30 H52 M20 40 H52 M76 30 H108 M76 40 H108',
  study: 'M30 8 H98 V30 H30 Z M14 30 H114 L128 66 H0 Z M40 18 H86 M20 44 H108 M14 54 H114',
  library: 'M36 10 H92 V66 H36 Z M46 10 V66 M56 26 H82 M56 36 H82 M24 2 L32 10 M104 2 L96 10 M20 40 H30 M98 40 H108',
  'flight-deck': 'M6 38 Q30 26 100 30 Q120 34 100 44 Q30 48 6 38 Z M48 30 L72 6 H84 L76 30 M48 44 L72 66 H84 L76 44 M10 34 L2 18 H14 L26 32 M64 66 V72 M44 72 H84',
  'mount-isa': 'M44 24 H84 L92 62 H36 Z M36 62 H92 V70 H36 Z M50 24 V14 H78 V24 M50 14 Q64 -4 78 14',
  schoolroom: 'M0 4 H128 V58 H0 Z M14 58 L6 72 M114 58 L122 72 M16 20 H70 M16 34 H94 M16 46 H52',
  workshop: 'M10 30 H118 V68 H10 Z M10 44 H118 M46 30 V18 H82 V30 M54 44 h20 v10 h-20 Z',
  attic: 'M8 28 Q64 0 120 28 V68 H8 Z M8 32 H120 M34 18 V68 M94 18 V68 M56 28 h16 v14 h-16 Z',
};
const EXTRAS = {
  'flight-deck': `<g class="prop">${lines('M108 18 V58', C.cyan, 3)}</g>`,
  'mount-isa': `<g class="flame">${solid('M64 34 Q76 48 64 56 Q52 48 64 34 Z', C.amber)}</g>`,
};
const item = (id, x, y) =>
  `<g class="item" transform="translate(${x} ${y})"><path d="${ITEM_ART[id]}" fill="${C.void}" stroke="${C.cyan}" stroke-width="3" stroke-linejoin="round"/>${EXTRAS[id] ?? ''}</g>`;

const storyWindow = (id, x, y, w, h) => {
  const shape = `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  return `<clipPath id="window-${id}">${shape}</clipPath><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.sky}"/>`
    + `<g clip-path="url(#window-${id})">${rain([x, y, w, h], 18, 0.75)}${lightning(`M${x + w * 0.7} ${y} L${x + w * 0.5} ${y + h * 0.45} h${w * 0.14} L${x + w * 0.35} ${y + h}`, [x, y, w, h])}</g>`
    + lines(`M${x} ${y} h${w} v${h} h${-w} Z M${x + w / 2} ${y} v${h} M${x} ${y + h / 2} h${w}`);
};

// Rooms are drawn around a 340 by 160 back wall, then moved down to sit in the middle of the picture.
const DROP = 50;
const SHELL = 'M-112 -50 L170 80 H510 L792 -50 M-74 390 L170 240 H510 L754 390 M170 80 V240 M510 80 V240 M10 390 L242 240 M206 390 L304 240 M474 390 L376 240 M670 390 L438 240';
const LAMP = lines('M400 80 V92 M382 112 L392 92 H408 L418 112 Z', C.amber);

function inside(id) {
  const ways = exits(id);
  const isHall = ways.back === undefined;
  const hotspots = [];
  const body = [lines(SHELL)];
  const door = (to, d, handle, box) => {
    body.push(lines(d, C.cyan, 3), lines(handle, C.cyan, 3));
    hotspots.push({ kind: 'door', to, label: NAMES[to], box });
  };

  if (ways.left) door(ways.left, 'M62 307 V76 L140 106 V258', 'M112 190 L130 188', [58, 76, 88, 232]);
  if (ways.right) door(ways.right, 'M618 307 V76 L540 106 V258', 'M568 190 L550 188', [534, 76, 88, 232]);

  if (isHall) {
    body.push(storyWindow(id, 270, 92, 136, 92));
    if (ways.up) {
      body.push(lines('M402 240 H420 V218 H438 V196 H456 V174 H474 V152 H492 V130 H508 M402 240 L492 130', C.cyan, 3));
      hotspots.push({ kind: 'stairs', to: ways.up, label: 'Stairs up', box: [400, 120, 110, 120] });
    }
    if (ways.down) {
      // An open trapdoor: the lid stands up behind a hole with steps going down into it.
      body.push(solid('M186 258 H262 L250 306 H162 Z', C.sky), lines('M186 258 H262 L250 306 H162 Z M183 270 H254 M177 282 H248 M171 294 H242', C.cyan, 3), lines('M186 258 L192 224 H268 L262 258', C.cyan, 3));
      hotspots.push({ kind: 'stairs', to: ways.down, label: 'Stairs down', box: [160, 222, 110, 86] });
    }
    if (id === 'hall') body.push(lines('M300 262 H380 M312 262 L304 318 M368 262 L376 318'));
    body.push(item(id, 276, 192));
    hotspots.push({ kind: 'item', label: ITEMS[id].name, box: [272, 188, 136, 80] });
    if (id === 'hall' || id === 'attic') hotspots.push({ kind: 'egg', egg: 'ghost', label: 'Ghost', box: [196, 104, 52, 58] });
  } else {
    body.push(storyWindow(id, 190, 96, 132, 96), LAMP);
    body.push(lines('M250 262 H430 L446 276 H234 Z M248 276 V312 M432 276 V312'));
    body.push(item(id, 276, 192));
    hotspots.push({ kind: 'item', label: ITEMS[id].name, box: [272, 188, 136, 80] });
    if (id === 'study') {
      body.push(lines('M428 118 H488 V190 H428 Z M442 180 Q458 148 474 180'), `<circle cx="458" cy="145" r="11" fill="none" stroke="${C.violet}" stroke-width="2"/>`);
      hotspots.push({ kind: 'egg', egg: 'portrait', label: 'Portrait', box: [428, 118, 60, 72] });
    } else {
      hotspots.push({ kind: 'egg', egg: 'ghost', label: 'Ghost', box: [440, 116, 48, 56] });
    }
  }
  return {
    svg: svg(`<g transform="translate(0 ${DROP})">${body.join('')}</g>`),
    hotspots: hotspots.map((h) => ({ ...h, box: [h.box[0], h.box[1] + DROP, h.box[2], h.box[3]] })),
  };
}

export const scene = (id) => ({ ...(id === OUTSIDE ? outside() : inside(id)), narration: NARRATION[id] });
