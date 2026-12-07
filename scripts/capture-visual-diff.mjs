import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';

const OUT_DIR = path.resolve('exports/qa-after');
fs.mkdirSync(OUT_DIR, { recursive: true });

const URL = 'http://localhost:4321/';

async function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log('[capture-visual-diff] Launching Chrome at 1920x1080...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--window-size=1920,1080'],
  });

  const errors = [];
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[console.error] ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));

  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('canvas', { timeout: 25000 });
  await wait(7000);

  // 1. Overview Hero (Golden Morning)
  await page.screenshot({ path: path.join(OUT_DIR, '01-overview-hero-after.png') });
  console.log('[capture-visual-diff] Saved 01-overview-hero-after.png');

  // 2. Sahyadri Mountains & Igatpuri (Zone 02 framing shows Farm + Mountains + Pre-Cool + Exit Gate)
  await page.keyboard.press('2');
  await wait(3200);
  await page.screenshot({ path: path.join(OUT_DIR, '02-sahyadri-mountains-and-igatpuri.png') });
  console.log('[capture-visual-diff] Saved 02-sahyadri-mountains-and-igatpuri.png');

  // 3. Foreground Dense Forest & Kasara Ghat Highway (Zone 03)
  await page.keyboard.press('3');
  await wait(3200);
  await page.screenshot({ path: path.join(OUT_DIR, '03-foreground-forest-and-highway.png') });
  console.log('[capture-visual-diff] Saved 03-foreground-forest-and-highway.png');

  // 4. Mumbai City & Arabian Sea (Zone 05)
  await page.keyboard.press('5');
  await wait(3400);
  await page.screenshot({ path: path.join(OUT_DIR, '04-mumbai-city-and-arabian-sea.png') });
  console.log('[capture-visual-diff] Saved 04-mumbai-city-and-arabian-sea.png');

  // 5. Overview in Sunset Mood
  await page.keyboard.press('r');
  await wait(2400);
  const sunsetBtn = page.locator('button[title="Switch lighting to Sunset"]').first();
  if (await sunsetBtn.isVisible().catch(() => false)) {
    await sunsetBtn.click();
    await wait(2200);
  }
  await page.screenshot({ path: path.join(OUT_DIR, '05-sunset-lighting-check.png') });
  console.log('[capture-visual-diff] Saved 05-sunset-lighting-check.png');

  await context.close();
  await browser.close();

  if (errors.length > 0) {
    console.error('[capture-visual-diff] Browser errors detected:\n' + errors.join('\n'));
    process.exit(1);
  }
  console.log('[capture-visual-diff] ALL 5 SCREENSHOTS CAPTURED WITH 0 ERRORS!');
}

run().catch((err) => {
  console.error('[capture-visual-diff] FAILED:', err);
  process.exit(1);
});
