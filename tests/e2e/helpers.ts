import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer, { type Browser, type Page } from 'puppeteer-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const EXAMPLE = path.join(ROOT, 'example');

const E2E_PORT = 5198;
export const E2E_URL = `http://localhost:${E2E_PORT}/`;

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter((p): p is string => Boolean(p));

/** Path to a Chrome/Chromium binary, or undefined when none is installed. */
export const findChrome = (): string | undefined => CHROME_CANDIDATES.find((p) => fs.existsSync(p));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const waitForServer = async (url: string, timeoutMs = 30_000): Promise<void> => {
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
  throw new Error(`Example dev server did not respond at ${url}`);
};

/** Boots the example app on E2E_PORT. Returns a stop function. */
export const startExampleServer = async (): Promise<{ stop: () => void }> => {
  const vite: ChildProcess = spawn('npx', ['vite', '--port', String(E2E_PORT), '--strictPort'], {
    cwd: EXAMPLE,
    stdio: 'ignore',
  });
  try {
    await waitForServer(E2E_URL);
  } catch (err) {
    vite.kill();
    throw err;
  }
  return { stop: () => vite.kill() };
};

export const launchBrowser = (executablePath: string): Promise<Browser> =>
  puppeteer.launch({ executablePath, headless: true });

export const clickByText = (page: Page, selector: string, text: string) =>
  page.evaluate(
    (sel, t) =>
      ([...document.querySelectorAll(sel)] as HTMLElement[])
        .find((el) => el.textContent?.trim() === t)
        ?.click(),
    selector,
    text
  );

export const waitForText = (page: Page, text: string, timeout = 10_000) =>
  page.waitForFunction((t) => document.body.innerText.includes(t), { timeout, polling: 100 }, text);

/**
 * Stubs the example's submission target (httpbin.org) so the suite runs
 * offline and deterministically — including the CORS preflight OPTIONS.
 */
export const stubSubmissions = async (page: Page) => {
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': '*',
  };
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    if (!req.url().includes('httpbin.org')) {
      void req.continue();
    } else if (req.method() === 'OPTIONS') {
      void req.respond({ status: 204, headers: cors });
    } else {
      void req.respond({
        status: 200,
        contentType: 'application/json',
        headers: cors,
        body: JSON.stringify({ ok: true }),
      });
    }
  });
};

/** Selects the "API + Annotation" demo mode in the example app. */
export const openApiExample = async (page: Page) => {
  await clickByText(page, 'button', 'API + Annotation');
  await page.waitForSelector('[data-html2canvas-ignore]', { timeout: 10_000 });
};
