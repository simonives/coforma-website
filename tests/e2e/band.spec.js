import { test, expect } from '@playwright/test';

const band = (page) => page.locator('#band');
const player = (page) => page.locator('#band-player');
const audioRequests = (page) => {
  const seen = [];
  page.on('request', (request) => { if (/\/audio\//.test(request.url())) seen.push(request.url()); });
  return seen;
};
const paused = (page) => player(page).evaluate((audio) => audio.paused);
const setHidden = (page, hidden) => page.evaluate((value) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);

// Silence stands in for the song: these tests are about the button, not the browser's decoder.
const silence = (seconds) => {
  const size = Math.round(seconds * 16000);
  const wav = Buffer.alloc(44 + size);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + size, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(16000, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(size, 40);
  return wav;
};
const serve = (page, seconds) => page.route('**/audio/**',
  (route) => route.fulfill({ contentType: 'audio/wav', body: silence(seconds) }));

test.beforeEach(({ page }) => serve(page, 10));

// GitHub's Linux WebKit has no dependable audio output, so playback is checked there in Chromium only.
// Run the tests on a Mac to cover Safari's engine.
const needsPlayback = ({ browserName }) =>
  test.skip(browserName === 'webkit' && process.platform === 'linux', 'no dependable audio on Linux WebKit');

test('nothing is fetched until the band is started', async ({ page }) => {
  const seen = audioRequests(page);
  await page.goto('/');
  await page.locator('#controls [data-go="hall"]').click();
  await page.waitForLoadState('networkidle');
  expect(seen).toEqual([]);
  await expect(player(page)).toHaveCount(0);
  await expect(band(page)).toHaveText('Start the band');
  await expect(band(page)).toHaveAccessibleDescription('Instrumental funk rock, no words, under 4 minutes.');
});

test('the button starts and stops the band', async ({ page, browserName }) => {
  needsPlayback({ browserName });
  const seen = audioRequests(page);
  await page.goto('/');
  await band(page).click();
  await expect(band(page)).toHaveText('Stop the band');
  await expect.poll(() => paused(page)).toBe(false);
  await expect.poll(() => seen.length).toBeGreaterThan(0);
  expect(seen[0]).toMatch(/\/audio\/band-v1\.(m4a|mp3)$/);
  await band(page).click();
  await expect(band(page)).toHaveText('Start the band');
  await expect(player(page)).toHaveCount(0);
  await band(page).click();
  await expect(band(page)).toHaveText('Stop the band');
});

test('the song ending resets the button', async ({ page, browserName }) => {
  needsPlayback({ browserName });
  await serve(page, 0.5);
  await page.goto('/');
  await band(page).click();
  await expect.poll(() => player(page).evaluate((audio) => audio.ended)).toBe(true);
  await expect(band(page)).toHaveText('Start the band');
});

test('it pauses in a hidden tab and carries on afterwards', async ({ page, browserName }) => {
  needsPlayback({ browserName });
  await page.goto('/');
  await band(page).click();
  await expect(band(page)).toHaveText('Stop the band');
  await setHidden(page, true);
  await expect.poll(() => paused(page)).toBe(true);
  await setHidden(page, false);
  await expect.poll(() => paused(page)).toBe(false);
});

test('a stopped band stays stopped when the tab returns', async ({ page, browserName }) => {
  needsPlayback({ browserName });
  await page.goto('/');
  await band(page).click();
  await band(page).click();
  await setHidden(page, true);
  await setHidden(page, false);
  await expect(player(page)).toHaveCount(0);
  await expect(band(page)).toHaveText('Start the band');
});

test('a failed load says so and resets the button', async ({ page }) => {
  await page.route('**/audio/**', (route) => route.fulfill({ status: 404, body: '' }));
  await page.goto('/');
  await band(page).click();
  await expect(page.locator('#status')).toHaveText("The band couldn't start.");
  await expect(band(page)).toHaveText('Start the band');
});
