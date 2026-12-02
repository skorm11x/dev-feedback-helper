// Regenerates the README screenshots in docs/.
// Boots the example app, captures with headless Chrome, and assembles
// docs/dev-feedback-banner.gif via ffmpeg.
//
// Usage:
//   npm run docs:screenshots
//
// Requirements:
//   - Google Chrome (or set CHROME_PATH to another Chromium binary)
//   - ffmpeg on PATH (GIF assembly is skipped with a warning if missing)

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLE = path.join(ROOT, 'example');
const DOCS = path.join(ROOT, 'docs');
const FRAMES = path.join(ROOT, '.docs-frames');
const PORT = 5199;
const URL = `http://localhost:${PORT}/`;

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

const chromePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!chromePath) {
  console.error('No Chrome/Chromium binary found. Set CHROME_PATH.');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const clickByText = (page, selector, text) =>
  page.evaluate(
    (sel, t) =>
      [...document.querySelectorAll(sel)].find((el) => el.textContent?.trim() === t)?.click(),
    selector,
    text
  );

const waitForText = (page, text, timeout = 8000) =>
  page.waitForFunction((t) => document.body.innerText.includes(t), { timeout, polling: 100 }, text);

async function waitForServer(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await sleep(250);
  }
  throw new Error(`Dev server did not respond at ${url}`);
}

// ---------- scenes ----------

async function captureOverview(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1235, height: 870, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  await page.goto(URL, { waitUntil: 'networkidle0' });
  await page.waitForSelector('[data-html2canvas-ignore]');
  await sleep(400);
  await page.screenshot({ path: path.join(DOCS, 'example_overview.png') });
  await page.close();
  console.log('captured docs/example_overview.png');
}

async function captureDarkTheme(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 832, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  await page.goto(URL, { waitUntil: 'networkidle0' });
  await clickByText(page, 'button', 'Custom onSubmit');
  await sleep(300);
  await clickByText(page, '[data-html2canvas-ignore]', 'REPORT BUG');
  await waitForText(page, 'Highlight Issues');
  await clickByText(page, '.MuiModal-root button', 'Confirm Annotations');
  await waitForText(page, 'Send Feedback');
  await sleep(400);
  await page.screenshot({ path: path.join(DOCS, 'dark_theme.png') });
  await page.close();
  console.log('captured docs/dark_theme.png');
}

async function captureGifFrames(browser) {
  fs.rmSync(FRAMES, { recursive: true, force: true });
  fs.mkdirSync(FRAMES, { recursive: true });

  const page = await browser.newPage();
  await page.setViewport({ width: 1024, height: 700, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  await page.goto(URL, { waitUntil: 'networkidle0' });

  let frame = 0;
  let recording = true;
  const snap = async () => {
    const n = String(frame++).padStart(3, '0');
    await page.screenshot({ path: path.join(FRAMES, `f${n}.png`) });
  };
  const loop = async () => {
    while (recording) {
      await snap();
      await sleep(180);
    }
  };
  loop();

  await sleep(600); // idle page
  await clickByText(page, '[data-html2canvas-ignore]', 'Feedback');
  await waitForText(page, 'Send Feedback');
  await sleep(900); // show empty form

  // open the select and choose Bug
  await page.evaluate(() =>
    document
      .querySelector('.MuiModal-root [role="combobox"]')
      ?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  );
  await sleep(500); // menu open frame
  await page.evaluate(() =>
    [...document.querySelectorAll('[role="option"]')].find((o) => o.textContent === 'Bug')?.click()
  );
  await sleep(600);

  // type the message
  await page.click('.MuiModal-root textarea');
  await page.keyboard.type("Save button doesn't respond on Safari", { delay: 45 });
  await sleep(500);

  await clickByText(page, '.MuiModal-root button', 'Submit Feedback');
  await waitForText(page, 'Thanks for your feedback!', 10000).catch(() => {});
  await sleep(1600); // success screen
  recording = false;
  await sleep(300);
  await page.close();
  console.log(`captured ${frame} gif frames`);
}

function assembleGif() {
  const out = path.join(DOCS, 'dev-feedback-banner.gif');
  const result = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-framerate',
      '5',
      '-i',
      path.join(FRAMES, 'f%03d.png'),
      '-vf',
      'scale=1024:-1:flags=lanczos,split[s0][s1];[s0]palettegen=stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=4',
      '-loop',
      '0',
      out,
    ],
    { stdio: 'pipe' }
  );

  if (result.error || result.status !== 0) {
    console.warn('ffmpeg failed or missing — frames kept in', FRAMES);
    return;
  }
  fs.rmSync(FRAMES, { recursive: true, force: true });
  console.log('captured docs/dev-feedback-banner.gif');
}

// ---------- main ----------

const vite = spawn('npx', ['vite', '--port', String(PORT)], { cwd: EXAMPLE, stdio: 'ignore' });

try {
  await waitForServer(URL);
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--force-device-scale-factor=2'],
  });
  try {
    await captureOverview(browser);
    await captureDarkTheme(browser);
    await captureGifFrames(browser);
  } finally {
    await browser.close();
  }
  assembleGif();
} finally {
  vite.kill();
}
