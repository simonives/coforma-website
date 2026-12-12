import { test, expect } from '@playwright/test';

const ROOMS = ['hall', 'study', 'library', 'flight-deck', 'mount-isa', 'schoolroom', 'workshop', 'attic'];
const room = (page, id) => page.locator(`[data-room-button="${id}"]`);
const character = (page) => page.locator('#character');
const dialog = (page) => page.locator('#room-dialog');
const title = (page) => dialog(page).locator('h2');

test('starts in the hall', async ({ page }) => {
  await page.goto('/');
  await expect(character(page)).toHaveAttribute('data-at', 'hall');
  await expect(page.locator('#story')).toBeHidden();
});

test('click opens a room', async ({ page }) => {
  await page.goto('/');
  await room(page, 'library').click();
  await expect(title(page)).toHaveText('Library: why');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await expect(room(page, 'library')).toBeFocused();
});

test('arrows move, Enter opens', async ({ page }) => {
  await page.goto('/');
  await expect(character(page)).toHaveAttribute('data-at', 'hall');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowUp');
  await expect(character(page)).toHaveAttribute('data-at', 'flight-deck');
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('Flight Deck: Virgin Australia');
});

test('tap opens a room', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only');
  await page.goto('/');
  await room(page, 'study').tap();
  await expect(title(page)).toHaveText('Study: who ran it');
});

test('tab order follows the story', async ({ page, browserName, isMobile }) => {
  test.skip(isMobile, 'keyboard only');
  await page.goto('/');
  await room(page, 'hall').focus();
  const seen = ['hall'];
  for (let i = 1; i < ROOMS.length; i++) {
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    seen.push(await page.evaluate(() => document.activeElement.dataset.roomButton));
  }
  expect(seen).toEqual(ROOMS);
});

test('latest choice wins', async ({ page }) => {
  await page.goto('/');
  await room(page, 'attic').click();
  await room(page, 'study').click();
  await expect(title(page)).toHaveText('Study: who ran it');
  await page.waitForTimeout(1200);
  await expect(dialog(page)).toHaveCount(1);
  await expect(title(page)).toHaveText('Study: who ran it');
  await expect(character(page)).toHaveAttribute('data-at', 'study');
});

test('modified arrows are left to the browser', async ({ page }) => {
  await page.goto('/');
  await expect(character(page)).toHaveAttribute('data-at', 'hall');
  await page.keyboard.press('Alt+ArrowLeft');
  await page.keyboard.press('Control+ArrowUp');
  await expect(character(page)).toHaveAttribute('data-at', 'hall');
});

test('arrows are ignored outside the house', async ({ page }) => {
  await page.goto('/');
  await page.locator('#plain-toggle').focus();
  await page.keyboard.press('ArrowUp');
  await expect(character(page)).toHaveAttribute('data-at', 'hall');
});

test('script blocked leaves the plain page', async ({ page }) => {
  await page.route('**/house.js', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('#story h2')).toHaveCount(8);
  for (const heading of await page.locator('#story h2').all()) await expect(heading).toBeVisible();
  await expect(page.locator('#plain-toggle')).toBeHidden();
});

test('deep link opens its room', async ({ page }) => {
  await page.goto('/#room-attic');
  await expect(title(page)).toHaveText('Attic: the last room');
});

test('unknown hash shows the house', async ({ page }) => {
  await page.goto('/#nonsense');
  await expect(room(page, 'hall')).toBeVisible();
  await expect(dialog(page)).toBeHidden();
});

test('plain page toggle', async ({ page }) => {
  await page.goto('/');
  await page.locator('#plain-toggle').click();
  await expect(page.locator('#story h2').nth(7)).toBeVisible();
  await expect(page.locator('#house')).toBeHidden();
  await page.locator('#plain-toggle').click();
  await expect(page.locator('#house')).toBeVisible();
  await expect(page.locator('#story')).toBeHidden();
});

test('visited rooms stay lit until reload', async ({ page }) => {
  await page.goto('/');
  await room(page, 'library').click();
  await expect(title(page)).toHaveText('Library: why');
  await page.keyboard.press('Escape');
  await expect(room(page, 'library')).toHaveClass(/is-visited/);
  await page.reload();
  await expect(room(page, 'library')).not.toHaveClass(/is-visited/);
});

const openEvery = async (page) => {
  for (const id of ROOMS) {
    await room(page, id).click();
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
  }
};
const ghosts = (page) => page.locator('.ghost');

test('ghosts can be stilled', async ({ page }) => {
  await page.goto('/');
  await expect(ghosts(page)).toHaveCount(3);
  await page.locator('#still-ghosts').click();
  await expect(page.locator('#still-ghosts')).toHaveAttribute('aria-pressed', 'true');
  for (const ghost of await ghosts(page).all()) await expect(ghost).toHaveCSS('animation-play-state', 'paused');
});

test('reduced motion keeps the ghosts still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(ghosts(page)).toHaveCount(3);
  for (const ghost of await ghosts(page).all()) await expect(ghost).toHaveCSS('animation-name', 'none');
});

test('ghosts never overlap a room', async ({ page }) => {
  await page.goto('/');
  await expect(ghosts(page)).toHaveCount(3);
  const boxes = async (locator) => Promise.all((await locator.all()).map((el) => el.boundingBox()));
  const rooms = await boxes(page.locator('[data-room-button]'));
  for (const g of await boxes(ghosts(page))) {
    for (const r of rooms) {
      const apart = g.x + g.width <= r.x || r.x + r.width <= g.x || g.y + g.height <= r.y || r.y + r.height <= g.y;
      expect(apart).toBe(true);
    }
  }
});

test('seeing every room brings the reward', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#reward')).toHaveText('');
  await expect(page.locator('#mortarboard')).toBeHidden();
  await openEvery(page);
  await expect(page.locator('#reward')).toHaveText("You've seen every room. The ghosts tip their hats.");
  await expect(page.locator('#mortarboard')).toBeVisible();
});

test('narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await room(page, 'schoolroom').click();
  await expect(title(page)).toHaveText('Schoolroom: Young People Ahead');
  await page.keyboard.press('Escape');
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(await fits()).toBe(true);
  for (const id of ROOMS) {
    const box = await room(page, id).boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await page.setViewportSize({ width: 568, height: 320 });
  expect(await fits()).toBe(true);
  const r = await room(page, 'schoolroom').boundingBox();
  const c = await character(page).boundingBox();
  expect(c.x >= r.x && c.x + c.width <= r.x + r.width && c.y >= r.y && c.y + c.height <= r.y + r.height).toBe(true);
});

test('art loads', async ({ page }) => {
  const failed = [];
  page.on('response', (response) => { if (response.status() >= 400) failed.push(response.url()); });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(ghosts(page)).toHaveCount(3);
  expect(failed).toEqual([]);
});

test('a visited room keeps its stairs', async ({ page }) => {
  await page.goto('/#room-hall');
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(room(page, 'hall')).toHaveClass(/is-visited/);
  await expect(room(page, 'hall')).toHaveCSS('background-image', /repeating-linear-gradient/);
});

test('Enter during a walk keeps the latest choice', async ({ page }) => {
  await page.goto('/');
  await expect(character(page)).toHaveAttribute('data-at', 'hall');
  await page.evaluate(() => {
    document.querySelector('[data-room-button="attic"]').click();
    document.activeElement.blur();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  });
  await page.waitForTimeout(1200);
  await expect(title(page)).toHaveText('Mount Isa Room: where it started');
  await expect(character(page)).toHaveAttribute('data-at', 'mount-isa');
});

test('the reward is announced once the last room is closed', async ({ page }) => {
  await page.goto('/');
  for (const id of ROOMS.slice(0, -1)) {
    await room(page, id).click();
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
  }
  await room(page, ROOMS.at(-1)).click();
  await expect(dialog(page)).toBeVisible();
  await expect(page.locator('#reward')).toHaveText('');
  await page.keyboard.press('Escape');
  await expect(page.locator('#reward')).toHaveText("You've seen every room. The ghosts tip their hats.");
});

test('a visited room says so visibly', async ({ page }) => {
  await page.goto('/#room-library');
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  const mark = room(page, 'library').getByText('visited');
  await expect(mark).toBeVisible();
  expect((await mark.boundingBox()).width).toBeGreaterThan(20);
});

test('arrows start from the focused room', async ({ page }) => {
  await page.goto('/');
  await room(page, 'library').focus();
  await page.keyboard.press('ArrowUp');
  await expect(character(page)).toHaveAttribute('data-at', 'schoolroom');
  await expect(room(page, 'schoolroom')).toBeFocused();
});
