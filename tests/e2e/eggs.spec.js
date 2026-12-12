import { test, expect } from '@playwright/test';

const dialog = (page) => page.locator('#room-dialog');
const title = (page) => dialog(page).locator('h2');
const egg = (page, name) => page.getByRole('button', { name, exact: true });
const close = async (page) => {
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
};
// Stillness keeps a drifting target under the pointer for the click.
const still = (page) => page.emulateMedia({ reducedMotion: 'reduce' });

for (const [name, heading] of [['Water tank', 'The water tank'], ['Windmill', 'The windmill'], ['Ghost', 'You caught a ghost']]) {
  test(`${name} answers outside`, async ({ page }) => {
    await still(page);
    await page.goto('/');
    await egg(page, name).click();
    await expect(title(page)).toHaveText(heading);
    await close(page);
    await expect(egg(page, name)).toBeFocused();
  });
}

test('portrait in the study', async ({ page }) => {
  await page.goto('/#room-study');
  await close(page);
  await egg(page, 'Portrait').click();
  await expect(title(page)).toHaveText('The portrait');
  await expect(dialog(page).locator('img[src="logo_web.png"]')).toBeVisible();
});

test('the neon sign answers the third tap', async ({ page }) => {
  await still(page);
  await page.goto('/');
  await egg(page, 'Neon sign').click();
  await egg(page, 'Neon sign').click();
  await expect(dialog(page)).toBeHidden();
  await egg(page, 'Neon sign').click();
  await expect(title(page)).toHaveText('Eudaimonia');
  await expect(page.locator('#view')).toHaveClass(/is-lit/);
});

test('typing the word lights the house', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.type('eudaimonia');
  await expect(title(page)).toHaveText('Eudaimonia');
});

test('reading all eight rooms is rewarded after the last page closes', async ({ page }) => {
  await page.goto('/');
  for (const id of ['hall', 'study', 'library', 'flight-deck', 'mount-isa', 'schoolroom', 'workshop', 'attic']) {
    await expect(page.locator('#reward')).toHaveText('');
    await page.locator('#jump summary').click();
    await page.locator(`[data-jump="${id}"]`).click();
    await expect(dialog(page)).toBeVisible();
    await close(page);
  }
  await expect(page.locator('#reward')).toHaveText("You've read every room. The ghosts tip their hats.");
  await expect(page.locator('#view')).toHaveClass(/is-complete/);
});

test('a ghost holds still under the keyboard', async ({ page }) => {
  await page.goto('/');
  await egg(page, 'Ghost').focus();
  await expect(egg(page, 'Ghost')).toHaveCSS('animation-play-state', 'paused');
});
