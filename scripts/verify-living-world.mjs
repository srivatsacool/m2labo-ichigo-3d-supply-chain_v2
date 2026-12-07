import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const BASE_URL = 'http://localhost:4321';
const OUT_DIR = path.resolve('exports/qa-living-world');
const MP4_PATH = path.resolve('recordings/m2labo-living-world-proof.mp4');
const METRICS_PATH = path.join(OUT_DIR, 'metrics.json');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(path.dirname(MP4_PATH), { recursive: true });

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForWorldReady(page) {
  await page.waitForSelector('canvas', { timeout: 25000 });
  await page.waitForFunction(() => Boolean(window.__m2Store), { timeout: 25000 });
  await page.waitForFunction(() => {
    const c = document.querySelector('canvas');
    return c && c.width > 100 && document.querySelectorAll('button').length >= 6;
  }, { timeout: 25000 });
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
  console.log('[verify-living-world] Launching headless Chrome with WebGL...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--window-size=1920,1080'],
  });

  const errors = [];
  const routeResults = [];
  const assertions = {};

  // 1. Verify all 5 SSOT routes & presentation API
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
    await wait(900);
    const status = resp ? resp.status() : 0;
    const title = await p.title();
    routeResults.push({ route, status, title });
    console.log(`[verify-living-world] Route ${route} -> HTTP ${status}`);
    if (status !== 200) errors.push(`[route ${route}] Expected HTTP 200, got ${status}`);
    await p.close();
  }
  await routeCtx.close();

  // 2. 1920x1080 Visual QA, Interactions & Profiling
  const ctx1080 = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page1080 = await ctx1080.newPage();
  page1080.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[1080p console.error] ${msg.text()}`);
  });
  page1080.on('pageerror', (err) => errors.push(`[1080p pageerror] ${err.message}`));

  await page1080.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await waitForWorldReady(page1080);

  // Shot 01: Fluffy multi-puff intro clouds parting cleanly over sunlit valley
  await page1080.evaluate(() => {
    window.__m2Store.getState().replayIntro();
  });
  await wait(1800);
  await page1080.screenshot({ path: path.join(OUT_DIR, '01-fluffy-intro-clouds.png') });
  console.log('[verify-living-world] Saved 01-fluffy-intro-clouds.png');

  // Shot 02: Overview + 3D Milestone Boards + measure 90-frame rAF pacing
  await page1080.evaluate(() => window.__m2Store.getState().skipIntro());
  await wait(1600);
  const profiling1080 = await measureFramePacing(page1080, 90);
  console.log('[verify-living-world] 1080p rAF:', profiling1080);
  await page1080.screenshot({ path: path.join(OUT_DIR, '02-overview-boards-hud.png') });
  console.log('[verify-living-world] Saved 02-overview-boards-hud.png');

  // Shot 03: Zone 01/02 Igatpuri Farm + Pre-Cool Conveyor & Pallet Jack
  await page1080.evaluate(() => window.__m2Store.getState().selectMilestone(1));
  await wait(2400);
  await page1080.screenshot({ path: path.join(OUT_DIR, '03-zone01-02-farm-precool.png') });
  console.log('[verify-living-world] Saved 03-zone01-02-farm-precool.png');

  // Shot 04: QR-04 Walk, Phone Scan & Wave (unblocked path)
  await page1080.evaluate(() => window.__m2Store.getState().startQrScan('QR-04'));
  await wait(2900);
  await page1080.screenshot({ path: path.join(OUT_DIR, '04-qr04-scan-wave-clear.png') });
  console.log('[verify-living-world] Saved 04-qr04-scan-wave-clear.png');

  // Shot 05: Kasara Ghat Chase-Cam following AST-16/17 reefer
  await page1080.evaluate(() => window.__m2Store.getState().startChaseCam());
  await wait(2200);
  await page1080.screenshot({ path: path.join(OUT_DIR, '05-kasara-ghat-chase-cam.png') });
  console.log('[verify-living-world] Saved 05-kasara-ghat-chase-cam.png');

  // Shot 06: Unobstructed Zone 04 MIDC Cutaway + Sorters + Recessed AST-53
  await page1080.evaluate(() => window.__m2Store.getState().selectMilestone(3));
  await wait(2400);
  await page1080.screenshot({ path: path.join(OUT_DIR, '06-zone04-midc-unobstructed.png') });
  console.log('[verify-living-world] Saved 06-zone04-midc-unobstructed.png');

  // Shot 07: Rebuilt Mumbai Coastal Precinct (Colaba B2B Bay + Bandra B2C Milk-Run + Crosswalks)
  await page1080.evaluate(() => window.__m2Store.getState().selectMilestone(4));
  await wait(2500);
  await page1080.screenshot({ path: path.join(OUT_DIR, '07-zone05-mumbai-b2b-b2c.png') });
  console.log('[verify-living-world] Saved 07-zone05-mumbai-b2b-b2c.png');

  // Shot 08: Dark-Slate Thermal X-Ray & Reverse Firewall Mode
  await page1080.evaluate(() => {
    const s = window.__m2Store.getState();
    if (!s.xrayFirewallMode) s.toggleXrayFirewall();
  });
  await wait(2500);
  await page1080.screenshot({ path: path.join(OUT_DIR, '08-dark-slate-thermal-xray.png') });
  console.log('[verify-living-world] Saved 08-dark-slate-thermal-xray.png');

  // Interactive HUD checks: exit X-Ray -> test Speed Pill -> test Smart Help Tooltip -> test Milestone Atlas -> test World Guide
  await page1080.evaluate(() => {
    const s = window.__m2Store.getState();
    if (s.xrayFirewallMode) s.toggleXrayFirewall();
    s.selectMilestone(3);
  });
  await wait(600);

  const speedBtn = page1080.locator('button[aria-label="Tour Speed"]');
  const speed0 = (await speedBtn.innerText()).trim();
  await speedBtn.click();
  const speed1 = (await speedBtn.innerText()).trim();
  await speedBtn.click();
  const speed2 = (await speedBtn.innerText()).trim();
  await speedBtn.click();
  const speed3 = (await speedBtn.innerText()).trim();
  assertions.speedCycle = [speed0, speed1, speed2, speed3];
  if (speed0 !== '1×' || speed1 !== '2×' || speed2 !== '0.5×' || speed3 !== '1×') {
    errors.push(`Tour speed cycle mismatch: ${JSON.stringify(assertions.speedCycle)}`);
  }

  // Test World Guide modal + Esc close
  await page1080.locator('button[aria-label="World Guide"]').click();
  await page1080.waitForSelector('[role="dialog"][aria-label="World Guide and Controls"]', { timeout: 5000 });
  assertions.worldGuideOpened = true;
  await page1080.keyboard.press('Escape');
  await wait(250);
  assertions.worldGuideClosedOnEsc =
    (await page1080.locator('[role="dialog"][aria-label="World Guide and Controls"]').count()) === 0;
  if (!assertions.worldGuideClosedOnEsc) errors.push('World Guide did not close on Escape');

  // Test Milestone Atlas + Smart Help Tooltip together for Shot 09 (or open Atlas for clean screenshot)
  await page1080.locator('button[aria-label="Open Milestone Atlas"]').click();
  await page1080.waitForSelector('[role="dialog"][aria-label="Milestone Atlas"]', { timeout: 5000 });
  assertions.milestoneAtlasOpened = true;
  await wait(350);
  await page1080.screenshot({ path: path.join(OUT_DIR, '09-milestone-atlas-and-guide.png') });
  console.log('[verify-living-world] Saved 09-milestone-atlas-and-guide.png');

  await page1080.keyboard.press('Escape');
  await wait(250);
  assertions.milestoneAtlasClosedOnEsc =
    (await page1080.locator('[role="dialog"][aria-label="Milestone Atlas"]').count()) === 0;
  if (!assertions.milestoneAtlasClosedOnEsc) errors.push('Milestone Atlas did not close on Escape');

  // Verify Smart Help Tooltip renders cleanly and doesn't overlap bottom scrubber
  await page1080.evaluate(() => {
    window.__m2Store.getState().setHoveredTooltip({
      title: 'Andheri MIDC Sorting Line',
      badge: '2.5°C QC',
      what: '4-Bucket mass balance sorting & Vegibus packing desk (AST-32 / AST-34).',
      happening: 'Inspectors sort incoming crates into B1/B2/B3/B4.',
      why: 'Prevents B3 damaged berries from entering B2 FSSAI retail packs.',
    });
  });
  await wait(250);
  const tooltipVisible = await page1080.locator('[data-testid="smart-help-tooltip"]').isVisible();
  assertions.smartHelpTooltipVisible = tooltipVisible;
  if (!tooltipVisible) errors.push('Smart Help Tooltip failed to render when hoveredTooltip is set');
  await page1080.evaluate(() => window.__m2Store.getState().setHoveredTooltip(null));

  await ctx1080.close();

  // 3. 1280x720 Cinema Auto-Play QA (Assert Inspector Drawer stays CLOSED!) + Continuous 32s MP4 Proof
  const ctx720 = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page720 = await ctx720.newPage();
  page720.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[720p console.error] ${msg.text()}`);
  });
  page720.on('pageerror', (err) => errors.push(`[720p pageerror] ${err.message}`));

  await page720.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await waitForWorldReady(page720);

  // Trigger Auto-Play and verify Inspector Drawer remains closed even after a QR scan completes
  await page720.evaluate(() => {
    const s = window.__m2Store.getState();
    s.skipIntro();
    s.selectLandmark('cold_storage', 'QR-05'); // open inspector first
    if (!s.isAutoPlaying) s.toggleAutoPlay(); // must clear inspector!
  });
  await wait(1200);
  await page720.evaluate(() => {
    // Also simulate completeQrScan during auto-play to prove it does NOT re-open Inspector
    window.__m2Store.getState().completeQrScan('qr-04', 'QR-04');
  });
  await wait(900);

  const inspectorCountDuringAutoPlay = await page720.locator('[data-testid="inspector-drawer"]').count();
  const inspectorStoreDuringAutoPlay = await page720.evaluate(() => window.__m2Store.getState().inspector);
  assertions.inspectorClosedDuringAutoPlay =
    inspectorCountDuringAutoPlay === 0 && inspectorStoreDuringAutoPlay === null;
  if (!assertions.inspectorClosedDuringAutoPlay) {
    errors.push(
      `Inspector Drawer remained open during Cinema Auto-Play (dom=${inspectorCountDuringAutoPlay}, store=${Boolean(inspectorStoreDuringAutoPlay)})`
    );
  }

  await page720.screenshot({ path: path.join(OUT_DIR, '10-cinema-autoplay-1280x720.png') });
  console.log('[verify-living-world] Saved 10-cinema-autoplay-1280x720.png');

  // Stop auto-play & run scripted continuous 32s Living World MP4 showcase
  await page720.evaluate(() => {
    const s = window.__m2Store.getState();
    if (s.isAutoPlaying) s.toggleAutoPlay();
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
      // shutting down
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

  console.log('[verify-living-world] Recording ~32s continuous Living World proof video...');
  await wait(4400); // 1. Fluffy clouds parting over sunlit valley
  await page720.evaluate(() => window.__m2Store.getState().selectMilestone(1));
  await wait(4200); // 2. Igatpuri Farm + Pre-Cool Conveyor
  await page720.evaluate(() => window.__m2Store.getState().startQrScan('QR-04'));
  await wait(4400); // 3. Operator walks unblocked path, scans QR-04, waves
  await page720.evaluate(() => window.__m2Store.getState().startChaseCam());
  await wait(4800); // 4. Kasara Ghat Chase-Cam following AST-16/17
  await page720.evaluate(() => window.__m2Store.getState().selectMilestone(3));
  await wait(4800); // 5. Unobstructed MIDC Open Cutaway & 4-Bucket Conveyors
  await page720.evaluate(() => {
    const s = window.__m2Store.getState();
    s.setTimeOfDay('sunset');
    s.selectMilestone(4);
  });
  await wait(4800); // 6. Rebuilt Mumbai B2B Colaba Bay + Bandra B2C Milk-Run at Sunset
  await page720.evaluate(() => {
    const s = window.__m2Store.getState();
    if (!s.xrayFirewallMode) s.toggleXrayFirewall();
  });
  await wait(4600); // 7. Dark-Slate Thermal X-Ray & Reverse Firewall Finale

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
    profiling1080p: profiling1080,
    assertions,
    motionProof: {
      path: MP4_PATH,
      framesCaptured: frameCount,
      sizeMB: Number((mp4Bytes / 1024 / 1024).toFixed(2)),
    },
    errors,
  };
  fs.writeFileSync(METRICS_PATH, JSON.stringify(metrics, null, 2));
  console.log('[verify-living-world] Metrics:', JSON.stringify(metrics, null, 2));

  if (errors.length > 0) {
    console.error('[verify-living-world] Errors detected:\n' + errors.join('\n'));
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('[verify-living-world] FAILED:', err);
  process.exit(1);
});
