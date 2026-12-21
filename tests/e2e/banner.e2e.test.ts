import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Browser, Page } from 'puppeteer-core';
import {
  E2E_URL,
  clickByText,
  findChrome,
  launchBrowser,
  openApiExample,
  startExampleServer,
  stubSubmissions,
  waitForText,
} from './helpers.js';

const chrome = findChrome();

// Skips entirely on machines without Chrome (set CHROME_PATH to override).
describe.skipIf(!chrome)('e2e: dev-feedback-banner', () => {
  let server: { stop: () => void };
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    server = await startExampleServer();
    browser = await launchBrowser(chrome!);

    // Absorb Vite's cold-start dep re-optimization: the first render can
    // trigger a re-bundle + page reload after `npm ci`.
    const warmup = await browser.newPage();
    await warmup.goto(E2E_URL, { waitUntil: 'networkidle0' });
    await warmup.waitForSelector('[data-html2canvas-ignore]', { timeout: 45_000 });
    await warmup.close();
  }, 90_000);

  afterAll(async () => {
    await browser?.close();
    server?.stop();
  });

  beforeEach(async () => {
    page = await browser.newPage();
    await stubSubmissions(page);
  });

  afterEach(async () => {
    await page.close();
  });

  it('submits feedback end-to-end: ribbon → annotate → form → success', async () => {
    await page.setViewport({ width: 1280, height: 800 });
    await page.goto(E2E_URL, { waitUntil: 'networkidle0' });
    await openApiExample(page);

    await clickByText(page, '[data-html2canvas-ignore]', 'Feedback');
    await waitForText(page, 'Highlight Issues'); // annotation stage
    await clickByText(page, '.MuiModal-root button', 'Confirm Annotations');
    await waitForText(page, 'Send Feedback');

    // select "Bug" in the MUI combobox
    await page.evaluate(() =>
      document
        .querySelector('.MuiModal-root [role="combobox"]')
        ?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    );
    await page.waitForSelector('[role="option"]');
    await page.evaluate(() =>
      ([...document.querySelectorAll('[role="option"]')] as HTMLElement[])
        .find((o) => o.textContent === 'Bug')
        ?.click()
    );
    await page.waitForSelector('[role="option"]', { hidden: true }); // menu closes with a transition

    await page.click('.MuiModal-root textarea');
    await page.keyboard.type('Save button does not respond on Safari', { delay: 10 });
    await clickByText(page, '.MuiModal-root button', 'Submit Feedback');

    await waitForText(page, 'Thanks for your feedback!');
  }, 60_000);

  it('opens the modal via the default keyboard shortcut', async () => {
    await page.setViewport({ width: 1280, height: 800 });
    await page.goto(E2E_URL, { waitUntil: 'networkidle0' });
    await page.waitForSelector('[data-html2canvas-ignore]');

    await page.keyboard.down('Control');
    await page.keyboard.down('Shift');
    await page.keyboard.press('f');
    await page.keyboard.up('Shift');
    await page.keyboard.up('Control');

    await waitForText(page, 'Send Feedback');
  }, 30_000);

  it('renders a full-screen sheet and skips annotation on a phone viewport', async () => {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(E2E_URL, { waitUntil: 'networkidle0' });
    await openApiExample(page);

    await clickByText(page, '[data-html2canvas-ignore]', 'Feedback');

    // Annotation is enabled in this config but must be skipped on mobile —
    // we land straight on the form with no 'Highlight Issues' stage.
    await waitForText(page, 'Send Feedback');

    const modalWidth = await page.evaluate(
      () =>
        document.querySelector('.MuiModal-root .MuiBox-root')?.getBoundingClientRect().width ?? 0
    );
    expect(modalWidth).toBeGreaterThanOrEqual(389); // ~100vw, border box
  }, 30_000);
});
