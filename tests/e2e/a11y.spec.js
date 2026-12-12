import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const violations = async (page) => (await new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
  .analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`);

for (const [name, path] of [['outside', '/'], ['open room', '/#room-study']]) {
  test(`${name} has no axe violations`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('#house')).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });
}

test('front hall has no axe violations', async ({ page }) => {
  await page.goto('/');
  await page.locator('#controls [data-go="hall"]').click();
  expect(await violations(page)).toEqual([]);
});

test('plain page has no axe violations', async ({ page }) => {
  await page.route('**/house.js', (route) => route.abort());
  await page.goto('/');
  expect(await violations(page)).toEqual([]);
});
