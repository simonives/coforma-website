import { test, expect } from '@playwright/test';

const dialog = (page) => page.locator('#room-dialog');
const title = (page) => dialog(page).locator('h2');
const view = (page) => page.locator('#view');
const close = async (page) => {
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
};

test('a finished effect does not replay later', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Windmill', exact: true }).click();
  await expect(title(page)).toHaveText('The windmill');
  await close(page);
  await expect(view(page)).not.toHaveClass(/spinning/);
});

test('the typed word beats a pending windmill', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Windmill', exact: true }).click();
  await page.keyboard.type('eudaimonia');
  await page.waitForTimeout(1200);
  await expect(title(page)).toHaveText('Eudaimonia');
});

test('moving while an item is being used opens nothing', async ({ page }) => {
  await page.goto('/#room-study');
  await close(page);
  await page.evaluate(() => {
    document.querySelector('#use').click();
    document.querySelector('#controls [data-go="hall"]').click();
  });
  await page.waitForTimeout(800);
  await expect(dialog(page)).toBeHidden();
});

test('the propeller spins', async ({ page }) => {
  await page.goto('/#room-flight-deck');
  await close(page);
  await page.locator('#use').click();
  const name = await page.locator('.prop').evaluate((el) => getComputedStyle(el).animationName);
  expect(name).not.toBe('none');
});

test('closing a page returns to the button that opened it', async ({ page }) => {
  await page.goto('/');
  await page.locator('#controls [data-go="hall"]').click();
  await page.locator('#use').click();
  await expect(dialog(page)).toBeVisible();
  await close(page);
  await expect(page.locator('#use')).toBeFocused();
});

test('the neon sign says something on each tap', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Neon sign' }).click();
  await expect(page.locator('#status')).toHaveText('The sign buzzes.');
});

test('the narration is announced once', async ({ page }) => {
  await page.goto('/');
  await expect(view(page)).not.toHaveAttribute('aria-describedby', /.*/);
});

test('Escape steps back towards the hall from any floor', async ({ page }) => {
  await page.goto('/');
  await page.locator('#controls [data-go="hall"]').click();
  await page.locator('#controls [data-go="mount-isa"]').click();
  await page.locator('#controls [data-go="attic"]').click();
  for (const id of ['mount-isa', 'hall', 'outside']) {
    await page.keyboard.press('Escape');
    await expect(page.locator('#house')).toHaveAttribute('data-scene', id);
  }
});
