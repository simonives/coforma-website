import { test, expect } from '@playwright/test';

const dialog = (page) => page.locator('#room-dialog');
const close = async (page) => {
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
};
const spinning = (page) => page.locator('#view .blades').evaluate((el) => {
  const style = getComputedStyle(el);
  return style.animationName === 'spin' && style.animationIterationCount === 'infinite';
});

test('the windmill keeps turning once started', async ({ page }) => {
  await page.goto('/');
  expect(await spinning(page)).toBe(false);
  await page.getByRole('button', { name: 'Windmill', exact: true }).click();
  await expect(dialog(page)).toBeVisible();
  await close(page);
  expect(await spinning(page)).toBe(true);
  await page.locator('#controls [data-go="hall"]').click();
  await page.locator('#controls [data-go="outside"]').click();
  expect(await spinning(page)).toBe(true);
  await page.locator('#motion').click();
  expect(await spinning(page)).toBe(false);
});

test('the signature and logo belong to the painting, not the typewriter', async ({ page }) => {
  await page.goto('/#room-study');
  await expect(dialog(page).locator('h2')).toHaveText('Study: who ran it');
  await expect(dialog(page).locator('img')).toHaveCount(0);
  await close(page);
  await page.getByRole('button', { name: 'Portrait', exact: true }).click();
  await expect(dialog(page).locator('img')).toHaveCount(2);
});

test('there is no plain page button', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /plain page/i })).toHaveCount(0);
});

test('every control sits under the house, the option in pink', async ({ page }) => {
  await page.goto('/');
  const bottom = await page.locator('#view').boundingBox().then((b) => b.y + b.height);
  for (const el of await page.locator('main button:visible, #house button:visible, #house summary, body > div button:visible').all()) {
    if (await el.evaluate((node) => Boolean(node.closest('#view, dialog')))) continue;
    expect((await el.boundingBox()).y).toBeGreaterThanOrEqual(bottom);
  }
  await expect(page.locator('#motion')).toHaveCSS('color', 'rgb(255, 121, 198)');
  await expect(page.locator('#controls button').first()).toHaveCSS('color', 'rgb(139, 233, 253)');
});

test('the title is in pixel lettering and still reads as text', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Coforma: Systems for Success' })).toBeVisible();
  const loaded = await page.locator('h1 img').evaluateAll((all) => all.length > 0 && all.every((img) => img.naturalWidth > 0));
  expect(loaded).toBe(true);
});

test('the study page is typed, and only the study', async ({ page }) => {
  const body = page.locator('#room-dialog .dialog-body p').first();
  await page.goto('/#room-study');
  await expect(body).toHaveCSS('font-family', /Courier/);
  await page.goto('/#room-library');
  await expect(body).not.toHaveCSS('font-family', /Courier/);
});
