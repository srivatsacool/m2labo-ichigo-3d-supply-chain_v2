import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const BASE_URL = 'http://localhost:4321';
const OUT_DIR = path.resolve('exports/qa-revamp');
const MP4_PATH = path.resolve('recordings/m2labo-revamp-motion-proof.mp4');
const METRICS_PATH = path.join(OUT_DIR, 'metrics.json');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(path.dirname(MP4_PATH), { recursive: true });

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForStore(page) {
  await page.waitForSelector('canvas', { timeout: 25000 });
  await page.waitForFunction(() => Boolean(window.__m2Store), { timeout: 20000 });
  // Ensure Drei Suspense & Meshopt models finish mounting into the scene
  await page.waitForFunction(() => {
    const c = document.querySelector('canvas');
    return c && c.width > 100 && document.querySelectorAll('button').length >= 12;
  }, { timeout: 20000 });
  await wait(4500);
}

async function measureFramePacing(page, frames = 60) {
  return page.evaluate((targetFrames) => {
    return new Promise((resolve) => {
      const deltas = [];
      let prev = performance.now();
      let count = 0;
      const step = (now) => {
        if (count > 0) deltas.push(now - prev);
        prev = now;
        count += 1;
        if (count <= targetFrames) {
          requestAnimationFrame(step);
        } else {
          const sorted = [...deltas].sort((a, b) => a - b);
          const avgMs = deltas.reduce((s, v) => s + v, 0) / deltas.length;
          const p50Ms = sorted[Math.floor(sorted.length * 0.5)] ?? avgMs;
          const p95Ms = sorted[Math.floor(sorted.length * 0.95)] ?? avgMs;
          const canvas = document.querySelector('canvas');
          resolve({
            samples: deltas.length,
            avgMs: Number(avgMs.toFixed(2)),
            avgFps: Number((1000 / avgMs).toFixed(1)),
            p50Ms: Number(p50Ms.toFixed(2)),
            p95Ms: Number(p95Ms.toFixed(2)),
            canvasWidth: canvas?.width ?? 0,
            canvasHeight: canvas?.height ?? 0,
          });
        }
      };
      requestAnimationFrame(step);
    });
  }, frames);
}

async function run() {
  console.log('[verify-world-revamp] Launching Chrome with WebGL...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--window-size=1920,1080'],
  });

  const errors = [];
  const routeResults = [];

  // 1. Verify all 4 SSOT routes
  const routeCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  for (const route of ['/', '/?mode=scan&room=ICHIGO', '/spec', '/qr-print']) {
    const p = await routeCtx.newPage();
    p.on('response', (res) => {
      if (res.status() >= 400) {
        console.log(`[verify-world-revamp] Route ${route} HTTP ${res.status()} -> ${res.url()}`);
        if (!res.url().endsWith('/favicon.ico')) {
          errors.push(`[route ${route} HTTP ${res.status()}] ${res.url()}`);
        }
      }
    });
    p.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (!text.includes('status of 404')) {
          errors.push(`[route ${route} console.error] ${text}`);
        }
      }
    });
    p.on('pageerror', (err) => errors.push(`[route ${route} pageerror] ${err.message}`));
    const resp = await p.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await wait(1200);
    const status = resp ? resp.status() : 0;
    const title = await p.title();
    routeResults.push({ route, status, title });
    console.log(`[verify-world-revamp] Route ${route} -> HTTP ${status} ("${title}")`);
    if (status !== 200) errors.push(`[route ${route}] Expected HTTP 200, got ${status}`);
    await p.close();
  }
  await routeCtx.close();

  // 2. 1920x1080 Visual QA & Profiling
  const ctx1080 = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page1080 = await ctx1080.newPage();
  page1080.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[1080p console.error] ${msg.text()}`);
  });
  page1080.on('pageerror', (err) => errors.push(`[1080p pageerror] ${err.message}`));

  await page1080.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await waitForStore(page1080);

  // Start paused on tour for deterministic zone framing, then measure rAF pacing
  await page1080.evaluate(() => {
    const s = window.__m2Store.getState();
    if (s.isAutoPlaying) s.toggleAutoPlay();
    s.setPlayMode('overview');
    s.setTimeOfDay('morning');
  });
  await wait(2400);

  const profiling = await measureFramePacing(page1080, 90);
  console.log('[verify-world-revamp] Frame pacing (1920x1080):', profiling);

  await page1080.screenshot({ path: path.join(OUT_DIR, '01-overview-morning.png') });
  console.log('[verify-world-revamp] Saved 01-overview-morning.png');

  const zoneCaptures = [
    { idx: 0, file: '02-zone01-igatpuri-farm.png', waitMs: 2600 },
    { idx: 1, file: '03-zone02-precool-qr04.png', waitMs: 2600 },
    { idx: 2, file: '04-zone03-kasara-waterfall.png', waitMs: 2600 },
    { idx: 3, file: '05-zone04-midc-unobstructed.png', waitMs: 2800 },
    { idx: 4, file: '06-zone05-mumbai-b2b-b2c.png', waitMs: 2800 },
    { idx: 5, file: '07-zone06-annex-firewall.png', waitMs: 2600 },
  ];

  for (const zc of zoneCaptures) {
    await page1080.evaluate((idx) => {
      const s = window.__m2Store.getState();
      s.setPlayMode('journey');
      s.selectMilestone(idx);
    }, zc.idx);
    await wait(zc.waitMs);
    await page1080.screenshot({ path: path.join(OUT_DIR, zc.file) });
    console.log(`[verify-world-revamp] Saved ${zc.file}`);
  }

  // Trigger QR-04 phone-scan in 3rd-person mode and verify non-active pins hide cleanly
  await page1080.evaluate(() => {
    const s = window.__m2Store.getState();
    s.selectMilestone(1);
    s.setPlayMode('thirdPerson');
    s.startQrScan('QR-04');
  });
  await wait(2200);
  const pinsDuringScan = await page1080.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const floatingPins = buttons.filter(
      (b) => !b.closest('.vision-glass-dark, .vision-glass-light, .vision-glass-drawer') && /\b0[1-6]|05A|05B\b/.test(b.textContent || '')
    );
    return floatingPins.length;
  });
  await page1080.screenshot({ path: path.join(OUT_DIR, '08-qr04-phone-scan-3p.png') });
  console.log(`[verify-world-revamp] Saved 08-qr04-phone-scan-3p.png (floating station pins count=${pinsDuringScan})`);

  await ctx1080.close();

  // 3. 1280x720 Sunset HUD check + 18–20s Motion Proof MP4
  const ctx720 = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page720 = await ctx720.newPage();
  page720.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[720p console.error] ${msg.text()}`);
  });
  page720.on('pageerror', (err) => errors.push(`[720p pageerror] ${err.message}`));

  await page720.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await waitForStore(page720);

  await page720.evaluate(() => {
    const s = window.__m2Store.getState();
    if (s.isAutoPlaying) s.toggleAutoPlay();
    s.setPlayMode('overview');
    s.setTimeOfDay('sunset');
  });
  await wait(3200);
  await page720.screenshot({ path: path.join(OUT_DIR, '09-overview-sunset-1280x720.png') });
  console.log('[verify-world-revamp] Saved 09-overview-sunset-1280x720.png');

  // Switch back to Morning for crisp 19s motion tour MP4
  await page720.evaluate(() => {
    const s = window.__m2Store.getState();
    s.setTimeOfDay('morning');
    s.setPlayMode('overview');
  });
  await wait(1600);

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

  const cdp = await ctx720.newCDPSession(page720);
  let frameCount = 0;
  let recording = true;

  cdp.on('Page.screencastFrame', async ({ data, sessionId }) => {
    try {
      await cdp.send('Page.screencastFrameAck', { sessionId });
    } catch {
      // ignore during shutdown
    }
    if (!recording || ffmpeg.stdin.destroyed) return;
    frameCount += 1;
    ffmpeg.stdin.write(Buffer.from(data, 'base64'));
  });

  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 90,
    maxWidth: 1280,
    maxHeight: 720,
    everyNthFrame: 1,
  });

  // 19s smooth continuous choreographed tour
  console.log('[verify-world-revamp] Recording motion tour (Overview -> Z3 -> Z4 -> Z5 -> Sunset)...');
  await wait(3500);
  await page720.evaluate(() => {
    const s = window.__m2Store.getState();
    s.setPlayMode('journey');
    s.selectMilestone(2); // Zone 03 Waterfall & Ghat
  });
  await wait(4000);
  await page720.evaluate(() => {
    window.__m2Store.getState().selectMilestone(3); // Zone 04 MIDC Hub
  });
  await wait(4000);
  await page720.evaluate(() => {
    window.__m2Store.getState().selectMilestone(4); // Zone 05 Mumbai City + Metro + B2B/B2C
  });
  await wait(4500);
  await page720.evaluate(() => {
    const s = window.__m2Store.getState();
    s.setPlayMode('overview');
    s.setTimeOfDay('sunset');
  });
  await wait(3000);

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

  const mp4Bytes = fs.statSync(MP4_PATH).size;
  const metrics = {
    timestamp: new Date().toISOString(),
    routes: routeResults,
    profiling1080p: profiling,
    pinsDuringScan,
    motionProof: {
      path: MP4_PATH,
      framesCaptured: frameCount,
      sizeMB: Number((mp4Bytes / 1024 / 1024).toFixed(2)),
    },
    errors,
  };
  fs.writeFileSync(METRICS_PATH, JSON.stringify(metrics, null, 2));
  console.log('[verify-world-revamp] Metrics:', JSON.stringify(metrics, null, 2));

  if (errors.length > 0) {
    console.error('[verify-world-revamp] Browser errors detected:\n' + errors.join('\n'));
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('[verify-world-revamp] FAILED:', err);
  process.exit(1);
});
