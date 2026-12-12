import { test, expect } from '@playwright/test';

const ROOMS = ['hall', 'study', 'library', 'flight-deck', 'mount-isa', 'schoolroom', 'workshop', 'attic'];
const house = (page) => page.locator('#house');
const go = (page, id) => page.locator(`#controls [data-go="${id}"]`);
const use = (page) => page.locator('#use');
const dialog = (page) => page.locator('#room-dialog');
const title = (page) => dialog(page).locator('h2');
const at = (page, id) => expect(house(page)).toHaveAttribute('data-scene', id);
const close = async (page) => {
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
};
const jump = async (page, id) => {
  await page.locator('#jump summary').click();
  await page.locator(`[data-jump="${id}"]`).click();
};

test('starts outside', async ({ page }) => {
  await page.goto('/');
  await at(page, 'outside');
  await expect(page.locator('#story')).toBeHidden();
  await expect(page.locator('#status')).toContainText('Queenslander');
});

test('walk in, turn left, use the item', async ({ page }) => {
  await page.goto('/');
  await go(page, 'hall').click();
  await go(page, 'study').click();
  await at(page, 'study');
  await expect(dialog(page)).toBeHidden();
  await use(page).click();
  await expect(title(page)).toHaveText('Study: who ran it');
  await close(page);
});

test('the picture itself can be used', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-spot="stairs:hall"]').click();
  await page.locator('[data-spot="door:library"]').click();
  await at(page, 'library');
  await page.locator('[data-spot="item"]').click();
  await expect(title(page)).toHaveText('Library: why');
});

test('arrows move and Enter uses', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Enter');
  await at(page, 'hall');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowLeft');
  await at(page, 'flight-deck');
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('Flight Deck: Virgin Australia');
});

test('Escape closes, then steps back', async ({ page }) => {
  await page.goto('/#room-study');
  await expect(title(page)).toHaveText('Study: who ran it');
  await close(page);
  await at(page, 'study');
  await page.keyboard.press('Escape');
  await at(page, 'hall');
});

test('focus is never lost on a move', async ({ page }) => {
  await page.goto('/');
  await go(page, 'hall').click();
  await go(page, 'study').click();
  await expect(page.locator('#view')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await at(page, 'hall');
  await expect(page.locator('#view')).toBeFocused();
});

test('modifier arrows are left to the browser', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Alt+ArrowUp');
  await at(page, 'outside');
});

test('jump opens any room in one step', async ({ page }) => {
  await page.goto('/');
  await jump(page, 'attic');
  await at(page, 'attic');
  await expect(title(page)).toHaveText('Attic: the last room');
  await expect(dialog(page)).toHaveCount(1);
});

test('hash link and hash change', async ({ page }) => {
  await page.goto('/#room-attic');
  await expect(title(page)).toHaveText('Attic: the last room');
  await close(page);
  await page.evaluate(() => { location.hash = '#room-library'; });
  await expect(title(page)).toHaveText('Library: why');
});

test('unknown hash starts outside', async ({ page }) => {
  await page.goto('/#room-nowhere');
  await at(page, 'outside');
  await expect(dialog(page)).toBeHidden();
});

test('plain page toggle and back', async ({ page }) => {
  await page.goto('/');
  await page.locator('#plain-toggle').click();
  await expect(page.locator('#story')).toBeVisible();
  await expect(house(page)).toBeHidden();
  await page.locator('#plain-toggle').click();
  await expect(house(page)).toBeVisible();
});

test('without the script the page is readable', async ({ page }) => {
  await page.route('**/house.js', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('#story h2')).toHaveCount(8);
  await expect(page.locator('#story h2').first()).toBeVisible();
  await expect(page.locator('#plain-toggle')).toBeHidden();
});

test('motion runs, and can be stilled', async ({ page }) => {
  await page.goto('/');
  const rain = page.locator('#view .rain');
  const moving = () => rain.evaluate((el) => getComputedStyle(el).animationName !== 'none');
  await expect(page.locator('#motion')).toHaveText('Still the house');
  expect(await moving()).toBe(true);
  await page.locator('#motion').click();
  await expect(page.locator('#motion')).toHaveText('Wake the house');
  expect(await moving()).toBe(false);
  expect(await page.locator('#view .lightning').evaluate((el) => getComputedStyle(el).opacity)).toBe('0');
});

test('reduced motion starts still and can be woken', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const ghost = page.locator('.spot-ghost');
  await expect(page.locator('#motion')).toHaveText('Wake the house');
  await expect(page.locator('body')).toHaveAttribute('data-motion', 'off');
  await page.locator('#motion').click();
  await expect(page.locator('body')).toHaveAttribute('data-motion', 'on');
  if (await ghost.count()) expect(await ghost.evaluate((el) => getComputedStyle(el).animationName)).not.toBe('none');
});

test('lightning is slow and single', async ({ page }) => {
  await page.goto('/');
  const seconds = await page.locator('#view .lightning').evaluate((el) => parseFloat(getComputedStyle(el).animationDuration));
  expect(seconds).toBeGreaterThanOrEqual(8);
});

test('narrow screen: no sideways scroll, targets 44px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  for (const id of ['outside', 'hall']) {
    await at(page, id);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    for (const spot of await page.locator('#view button').all()) {
      const box = await spot.boundingBox();
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(43.5);
    }
    if (id === 'outside') await go(page, 'hall').click();
  }
  await page.locator('#controls [data-go="study"]').click();
  await use(page).click();
  await expect(dialog(page)).toBeVisible();
  expect((await dialog(page).boundingBox()).width).toBeGreaterThanOrEqual(319);
});

test('a read room says so on its door', async ({ page }) => {
  await page.goto('/#room-study');
  await close(page);
  await page.keyboard.press('Escape');
  await expect(go(page, 'study')).toContainText('read');
});

test('every room has its own item and words', async ({ page }) => {
  await page.goto('/');
  for (const id of ROOMS) {
    await jump(page, id);
    await expect(title(page)).not.toHaveText('');
    await close(page);
    await expect(use(page)).toBeVisible();
  }
});
