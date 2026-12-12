import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const violations = async (page) => (await new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
  .analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`);

test('house has no axe violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-room-button]')).toHaveCount(8);
  expect(await violations(page)).toEqual([]);
});

test('open room has no axe violations', async ({ page }) => {
  await page.goto('/#room-study');
  await expect(page.locator('#room-dialog')).toBeVisible();
  expect(await violations(page)).toEqual([]);
});

test('plain page has no axe violations', async ({ page }) => {
  await page.goto('/');
  await page.locator('#plain-toggle').click();
  expect(await violations(page)).toEqual([]);
});
