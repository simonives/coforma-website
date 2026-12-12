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
