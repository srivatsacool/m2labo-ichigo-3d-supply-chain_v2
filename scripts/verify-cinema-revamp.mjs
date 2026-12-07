import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const BASE_URL = 'http://localhost:4321';
const OUT_DIR = path.resolve('exports/qa-cinema');
const MP4_PATH = path.resolve('recordings/m2labo-cinema-director-proof.mp4');
const METRICS_PATH = path.join(OUT_DIR, 'metrics.json');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(path.dirname(MP4_PATH), { recursive: true });

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForWorldReady(page) {
  await page.waitForSelector('canvas', { timeout: 25000 });
  await page.waitForFunction(() => Boolean(window.__m2Store), { timeout: 20000 });
  await page.waitForFunction(() => {
    const c = document.querySelector('canvas');
    return c && c.width > 100 && document.querySelectorAll('button').length >= 6;
  }, { timeout: 20000 });
  await wait(7000);
}

async function measureFramePacing(page, frames = 90) {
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
  console.log('[verify-cinema-revamp] Launching Chrome with WebGL...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--window-size=1920,1080'],
  });

  const errors = [];
  const routeResults = [];

  // 1. Verify all 5 SSOT routes & API endpoint
  const routeCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  for (const route of ['/', '/?mode=scan&room=ICHIGO', '/spec', '/qr-print', '/api/presentation/state?room=ICHIGO']) {
    const p = await routeCtx.newPage();
    p.on('response', (res) => {
      if (res.status() >= 400 && !res.url().endsWith('/favicon.ico')) {
        errors.push(`[route ${route} HTTP ${res.status()}] ${res.url()}`);
      }
    });
    p.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('status of 404')) {
        errors.push(`[route ${route} console.error] ${msg.text()}`);
      }
    });
    p.on('pageerror', (err) => errors.push(`[route ${route} pageerror] ${err.message}`));

    const resp = await p.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await wait(1000);
    const status = resp ? resp.status() : 0;
    const title = await p.title();
    routeResults.push({ route, status, title });
    console.log(`[verify-cinema-revamp] Route ${route} -> HTTP ${status}`);
    if (status !== 200) errors.push(`[route ${route}] Expected HTTP 200, got ${status}`);
    await p.close();
  }
  await routeCtx.close();

  // 2. 1920x1080 Cinema Director Visual QA & Profiling
  const ctx1080 = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page1080 = await ctx1080.newPage();
  page1080.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[1080p console.error] ${msg.text()}`);
  });
  page1080.on('pageerror', (err) => errors.push(`[1080p pageerror] ${err.message}`));

  await page1080.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await waitForWorldReady(page1080);

  // Capture Cloud-Descent Intro mid-descent (t ~ 1.7s -> valley peeking through parting clouds)
  await page1080.evaluate(() => {
    window.__m2Store.getState().replayIntro();
  });
  await wait(1950);
  await page1080.screenshot({ path: path.join(OUT_DIR, '01-intro-cloud-descent.png') });
  console.log('[verify-cinema-revamp] Saved 01-intro-cloud-descent.png');

  // Settle into Clean Overview + measure frame pacing
  await wait(2900);
  await page1080.evaluate(() => {
    window.__m2Store.getState().skipIntro();
  });
  await wait(1200);
  const profiling = await measureFramePacing(page1080, 90);
  console.log('[verify-cinema-revamp] Frame pacing (1920x1080):', profiling);

  await page1080.screenshot({ path: path.join(OUT_DIR, '02-overview-minimal-hud.png') });
  console.log('[verify-cinema-revamp] Saved 02-overview-minimal-hud.png');

  // Zone 01 Igatpuri Farm
  await page1080.evaluate(() => window.__m2Store.getState().selectMilestone(0));
  await wait(2400);
  await page1080.screenshot({ path: path.join(OUT_DIR, '03-zone01-igatpuri-farm.png') });
  console.log('[verify-cinema-revamp] Saved 03-zone01-igatpuri-farm.png');

  // QR-04 Phone Scan + Overhead All-Clear Wave Cutscene
  await page1080.evaluate(() => window.__m2Store.getState().startQrScan('QR-04'));
  await wait(2950);
  await page1080.screenshot({ path: path.join(OUT_DIR, '04-qr04-scan-wave-3p.png') });
  console.log('[verify-cinema-revamp] Saved 04-qr04-scan-wave-3p.png');

  // Low-Angle Kasara Ghat Chase-Cam tracking AST-17
  await page1080.evaluate(() => window.__m2Store.getState().startChaseCam());
  await wait(2000);
  await page1080.screenshot({ path: path.join(OUT_DIR, '05-kasara-ghat-chase-cam.png') });
  console.log('[verify-cinema-revamp] Saved 05-kasara-ghat-chase-cam.png');

  // Zone 04 Unobstructed MIDC Cutaway (AST-53 relocated to West side wing!)
  await page1080.evaluate(() => window.__m2Store.getState().selectMilestone(3));
  await wait(2400);
  await page1080.screenshot({ path: path.join(OUT_DIR, '06-zone04-midc-unobstructed.png') });
  console.log('[verify-cinema-revamp] Saved 06-zone04-midc-unobstructed.png');

  // Zone 06 Reverse Firewall X-Ray Overlay (Flow A Cyan vs Flow B Amber)
  await page1080.evaluate(() => {
    const s = window.__m2Store.getState();
    if (!s.xrayFirewallMode) s.toggleXrayFirewall();
  });
  await wait(2400);
  await page1080.screenshot({ path: path.join(OUT_DIR, '07-zone06-reverse-firewall-xray.png') });
  console.log('[verify-cinema-revamp] Saved 07-zone06-reverse-firewall-xray.png');

  // Zone 05 Mumbai Coastal B2B / B2C + Curved SE Promenade
  await page1080.evaluate(() => window.__m2Store.getState().selectMilestone(4));
  await wait(2400);
  await page1080.screenshot({ path: path.join(OUT_DIR, '08-zone05-mumbai-b2b-b2c.png') });
  console.log('[verify-cinema-revamp] Saved 08-zone05-mumbai-b2b-b2c.png');

  await ctx1080.close();

  // 3. 1280x720 Minimalist HUD Sunset Screenshot + 25s Continuous Cinema Director Video
  const ctx720 = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page720 = await ctx720.newPage();
  page720.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[720p console.error] ${msg.text()}`);
  });
  page720.on('pageerror', (err) => errors.push(`[720p pageerror] ${err.message}`));

  await page720.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await waitForWorldReady(page720);

  await page720.evaluate(() => {
    const s = window.__m2Store.getState();
    s.skipIntro();
    s.setPlayMode('overview');
    s.setTimeOfDay('sunset');
  });
  await wait(2400);
  await page720.screenshot({ path: path.join(OUT_DIR, '09-minimal-hud-sunset-1280x720.png') });
  console.log('[verify-cinema-revamp] Saved 09-minimal-hud-sunset-1280x720.png');

  // Prepare continuous 25s Cinema Director Proof Recording (Morning -> Intro -> QR-04 -> ChaseCam -> MIDC -> XRay -> Mumbai)
  await page720.evaluate(() => {
    const s = window.__m2Store.getState();
    s.setTimeOfDay('morning');
    s.replayIntro();
  });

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
      // shutdown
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

  console.log('[verify-cinema-revamp] Recording 25s Cinema Director Proof Video...');
  await wait(4200); // 1. Cloud-Descent Intro -> Overview Sweep
  await page720.evaluate(() => window.__m2Store.getState().startQrScan('QR-04'));
  await wait(4200); // 2. QR-04 Walk, Phone Scan, Wave All-Clear, Boom Lift & Reefer Launch -> auto Chase-Cam!
  await page720.evaluate(() => window.__m2Store.getState().startChaseCam());
  await wait(4500); // 3. Smooth Kasara Ghat Chase-Cam following AST-17
  await page720.evaluate(() => window.__m2Store.getState().selectMilestone(3));
  await wait(4000); // 4. Unobstructed MIDC Open Dollhouse Cutaway
  await page720.evaluate(() => {
    const s = window.__m2Store.getState();
    if (!s.xrayFirewallMode) s.toggleXrayFirewall();
  });
  await wait(4000); // 5. Reverse Firewall X-Ray (Flow A Cyan vs Flow B Amber)
  await page720.evaluate(() => window.__m2Store.getState().selectMilestone(4));
  await wait(4200); // 6. Mumbai Coastal B2B/B2C & Sunset finale

  recording = false;
  await cdp.send('Page.stopScreencast').catch(() => {});
  ffmpeg.stdin.end();

  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}\n${ffmpegErr.slice(-800)}`));
    });
  });

  await ctx720.close();
  await browser.close();

  const mp4Bytes = fs.statSync(MP4_PATH).size;
  const metrics = {
    timestamp: new Date().toISOString(),
    routes: routeResults,
    profiling1080p: profiling,
    motionProof: {
      path: MP4_PATH,
      framesCaptured: frameCount,
      sizeMB: Number((mp4Bytes / 1024 / 1024).toFixed(2)),
    },
    errors,
  };
  fs.writeFileSync(METRICS_PATH, JSON.stringify(metrics, null, 2));
  console.log('[verify-cinema-revamp] Metrics:', JSON.stringify(metrics, null, 2));

  if (errors.length > 0) {
    console.error('[verify-cinema-revamp] Errors detected:\n' + errors.join('\n'));
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('[verify-cinema-revamp] FAILED:', err);
  process.exit(1);
});
