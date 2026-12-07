import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';

const OUT_DIR = path.resolve('recordings');
const QA_DIR = path.resolve('exports/qa-screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(QA_DIR, { recursive: true });

const URL = 'http://localhost:4321/';
const MP4_PATH = path.join(OUT_DIR, 'm2labo-living-world.mp4');
const POSTER_PATH = path.resolve('exports/m2labo-full-journey-poster.jpg');

async function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log('[astro-qa-video] Launching Chrome (WebGL enabled)...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--window-size=1920,1080'],
  });

  const errors = [];

  // --- PART A: 1920x1080 Time-of-Day & Hero QA Screenshots ---
  const ctx1080 = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page1080 = await ctx1080.newPage();
  page1080.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[1080p console.error] ${msg.text()}`);
  });
  page1080.on('pageerror', (err) => errors.push(`[1080p pageerror] ${err.message}`));

  await page1080.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page1080.waitForSelector('canvas', { timeout: 25000 });
  await wait(6500);

  await page1080.screenshot({ path: path.join(QA_DIR, '01_golden_morning_1920x1080.png') });
  console.log('[astro-qa-video] Saved 01_golden_morning_1920x1080.png');

  // Switch to Dawn Harvest
  const dawnBtn = page1080.locator('button[title="Switch lighting to Dawn"]').first();
  if (await dawnBtn.isVisible().catch(() => false)) {
    await dawnBtn.click();
    await wait(1600);
    await page1080.screenshot({ path: path.join(QA_DIR, '02_dawn_harvest_1920x1080.png') });
    console.log('[astro-qa-video] Saved 02_dawn_harvest_1920x1080.png');
  }

  // Switch to Mumbai Sunset
  const sunsetBtn = page1080.locator('button[title="Switch lighting to Sunset"]').first();
  if (await sunsetBtn.isVisible().catch(() => false)) {
    await sunsetBtn.click();
    await wait(1600);
    await page1080.screenshot({ path: path.join(QA_DIR, '03_mumbai_sunset_1920x1080.png') });
    console.log('[astro-qa-video] Saved 03_mumbai_sunset_1920x1080.png');
  }

  // Back to Golden Morning + Cinema Mode
  const morningBtn = page1080.locator('button[title="Switch lighting to Morning"]').first();
  if (await morningBtn.isVisible().catch(() => false)) await morningBtn.click();
  await wait(1200);
  await page1080.keyboard.press('h');
  await wait(800);
  await page1080.screenshot({ path: path.join(QA_DIR, '04_cinema_mode_1920x1080.png') });
  console.log('[astro-qa-video] Saved 04_cinema_mode_1920x1080.png');
  await ctx1080.close();

  // --- PART B: 1280x720 Zone QA + Smooth 45s Open-World Journey Video ---
  const ctx720 = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx720.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[720p console.error] ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`[720p pageerror] ${err.message}`));

  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('canvas', { timeout: 25000 });
  await wait(6500);

  const ffmpeg = spawn(
    'ffmpeg',
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-use_wallclock_as_timestamps', '1',
      '-i', 'pipe:0',
      '-vf', 'scale=1280:720:flags=lanczos,fps=30',
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '20',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      MP4_PATH,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  let ffmpegErr = '';
  ffmpeg.stderr.on('data', (d) => {
    ffmpegErr += d.toString();
  });

  const cdp = await ctx720.newCDPSession(page);
  let frameCount = 0;
  let recording = true;

  cdp.on('Page.screencastFrame', async ({ data, sessionId }) => {
    try {
      await cdp.send('Page.screencastFrameAck', { sessionId });
    } catch {
      // closing
    }
    if (!recording || ffmpeg.stdin.destroyed) return;
    frameCount += 1;
    ffmpeg.stdin.write(Buffer.from(data, 'base64'));
  });

  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 92,
    maxWidth: 1280,
    maxHeight: 720,
    everyNthFrame: 1,
  });

  // Scene 1: Overview Hero (4.5s)
  console.log('[astro-qa-video] Scene 1: Golden Morning Overview');
  await wait(4500);

  // Scene 2: Zone 01 Igatpuri Plateau (5s)
  console.log('[astro-qa-video] Scene 2: Zone 01 — Igatpuri Plateau (y=+14m)');
  await page.keyboard.press('1');
  await wait(3000);
  await page.screenshot({ path: path.join(QA_DIR, '05_igatpuri_plateau_1280x720.png') });
  await wait(2000);

  // Scene 3: Zone 02 Pre-Cool & Igatpuri Exit Gate (QR-04 + FASTag > ₹1,000 Boom)
  console.log('[astro-qa-video] Scene 3: Zone 02 — Igatpuri Exit Gate (QR-04 + FASTag > ₹1,000)');
  await page.keyboard.press('2');
  await wait(3200);
  await page.screenshot({ path: path.join(QA_DIR, '05b_igatpuri_exit_gate_qr04_1280x720.png') });
  await wait(2400);

  // Scene 4: Zone 03 Kasara Ghat Viaduct & FASTag (5.5s)
  console.log('[astro-qa-video] Scene 4: Zone 03 — Kasara Ghat Viaduct & FASTag');
  await page.keyboard.press('3');
  await wait(3200);
  await page.screenshot({ path: path.join(QA_DIR, '06_kasara_viaduct_fastag_1280x720.png') });
  await wait(2200);

  // Scene 5: Zone 04 Andheri MIDC Open Cutaway (5.5s)
  console.log('[astro-qa-video] Scene 5: Zone 04 — MIDC Open Cutaway (2.5°C)');
  await page.keyboard.press('4');
  await wait(3200);
  await page.screenshot({ path: path.join(QA_DIR, '07_midc_open_cutaway_1280x720.png') });
  await wait(2200);

  // Scene 6: 3rd-Person WASD Explorer inside MIDC (4.5s)
  console.log('[astro-qa-video] Scene 6: 3rd-Person Explorer (AST-01 WASD)');
  const tpBtn = page.locator('button', { hasText: '3rd Person' }).first();
  if (await tpBtn.isVisible().catch(() => false)) {
    await tpBtn.click();
    await wait(2200);
    await page.screenshot({ path: path.join(QA_DIR, '08_third_person_explorer_1280x720.png') });
    await wait(2200);
  }

  // Scene 7: Zone 05 Mumbai Voxel City + Sunset Mood + Pair Phone QR (6s)
  console.log('[astro-qa-video] Scene 7: Zone 05 — Mumbai Voxel City & Sunset');
  await page.keyboard.press('5');
  const pairBtn = page.locator('button', { hasText: 'Pair Phone' }).first();
  if (await pairBtn.isVisible().catch(() => false)) await pairBtn.click();
  await wait(3200);
  await page.screenshot({ path: path.join(QA_DIR, '09_mumbai_voxel_city_1280x720.png') });
  await page.keyboard.press('Escape');
  await wait(2000);

  // Scene 8: Zone 06 Open-Front AST-53 Frozen Annex & Reverse Firewall (switch back to Journey mode!)
  console.log('[astro-qa-video] Scene 8: Zone 06 — Open-Front AST-53 Frozen Annex (-18°C)');
  const journeyBtn = page.locator('button', { hasText: 'Journey' }).first();
  if (await journeyBtn.isVisible().catch(() => false)) await journeyBtn.click();
  await page.keyboard.press('6');
  await wait(3200);
  await page.screenshot({ path: path.join(QA_DIR, '10_ast53_frozen_annex_1280x720.png') });
  await wait(2200);

  // Scene 9: Finale Coastal Panorama (4s)
  console.log('[astro-qa-video] Scene 9: Finale Panorama');
  await page.keyboard.press('r');
  await wait(4000);

  recording = false;
  await cdp.send('Page.stopScreencast').catch(() => {});
  ffmpeg.stdin.end();

  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}\n${ffmpegErr.slice(-800)}`));
    });
  });

  await ctx720.close();
  await browser.close();

  execFileSync(
    'ffmpeg',
    ['-y', '-ss', '1.5', '-i', MP4_PATH, '-frames:v', '1', '-q:v', '2', POSTER_PATH],
    { stdio: 'ignore' }
  );

  const stats = fs.statSync(MP4_PATH);
  console.log(
    `[astro-qa-video] DONE! Frames=${frameCount} | Errors=${errors.length} | MP4=${MP4_PATH} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`
  );
  if (errors.length > 0) {
    console.error('[astro-qa-video] Browser errors detected:\n' + errors.join('\n'));
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('[astro-qa-video] FAILED:', err);
  process.exit(1);
});
