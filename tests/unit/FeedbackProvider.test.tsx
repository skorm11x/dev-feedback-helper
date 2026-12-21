import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import html2canvas from 'html2canvas';
import { FeedbackProvider } from '../../src';
import type { FeedbackConfig, FeedbackPayload } from '../../src';
import { stubMatchMedia } from './setup';

vi.mock('html2canvas', () => ({ default: vi.fn() }));

const makeConfig = (overrides: Partial<FeedbackConfig> = {}): FeedbackConfig => ({
  fields: [
    { id: 'type', label: 'Type', type: 'select', options: ['Bug', 'Feature'], required: true },
    { id: 'msg', label: 'Message', type: 'textarea', required: true },
  ],
  onSubmit: vi.fn(),
  ...overrides,
});

const renderFeedback = (config: FeedbackConfig) =>
  render(
    <FeedbackProvider config={config}>
      <div>app content</div>
    </FeedbackProvider>
  );

const openModal = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByText('Feedback'));
  await screen.findByText('Send Feedback');
};

const fillForm = async (user: ReturnType<typeof userEvent.setup>, message = 'it broke') => {
  await user.click(screen.getByRole('combobox', { name: 'Type' }));
  await user.click(await screen.findByRole('option', { name: 'Bug' }));
  await user.type(screen.getByRole('textbox', { name: 'Message' }), message);
};

const submit = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: 'Submit Feedback' }));
};

beforeEach(() => {
  vi.mocked(html2canvas).mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ribbon and modal', () => {
  it('renders the ribbon with the configured label', () => {
    renderFeedback(makeConfig({ ribbonLabel: 'REPORT' }));
    const ribbon = screen.getByText('REPORT');
    expect(ribbon).toBeInTheDocument();
    // Regression: must stay under MUI's modal layer (1300)
    expect(ribbon.style.zIndex).toBe('1200');
  });

  it('opens the form modal when the ribbon is clicked', async () => {
    const user = userEvent.setup();
    renderFeedback(makeConfig());
    await openModal(user);
    expect(screen.getByText('Send Feedback')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeInTheDocument();
  });

  it('opens via the default keyboard shortcut', async () => {
    const user = userEvent.setup();
    renderFeedback(makeConfig());
    await user.keyboard('{Control>}{Shift>}f{/Shift}{/Control}');
    expect(await screen.findByText('Send Feedback')).toBeInTheDocument();
  });

  it('opens via a custom keyboard shortcut', async () => {
    const user = userEvent.setup();
    renderFeedback(makeConfig({ keyboardShortcut: 'ctrl+alt+b' }));
    await user.keyboard('{Control>}{Alt>}b{/Alt}{/Control}');
    expect(await screen.findByText('Send Feedback')).toBeInTheDocument();
  });

  it('does not open when the keyboard shortcut is disabled', async () => {
    const user = userEvent.setup();
    renderFeedback(makeConfig({ enableKeyboard: false }));
    await user.keyboard('{Control>}{Shift>}f{/Shift}{/Control}');
    expect(screen.queryByText('Send Feedback')).not.toBeInTheDocument();
  });

  it('shows the configured modalTitle instead of the stage title', async () => {
    // Regression: previously a custom modalTitle replaced the whole UI with a string
    const user = userEvent.setup();
    renderFeedback(makeConfig({ modalTitle: 'Report a Problem' }));
    await user.click(screen.getByText('Feedback'));
    expect(await screen.findByText('Report a Problem')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeInTheDocument();
    // Issue #1: the ribbon itself must survive a configured modalTitle
    expect(screen.getByText('Feedback')).toBeInTheDocument();
  });

  it('closes via the Cancel button', async () => {
    const user = userEvent.setup();
    renderFeedback(makeConfig());
    await openModal(user);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByText('Send Feedback')).not.toBeInTheDocument());
  });
});

describe('form validation', () => {
  it('blocks submission when required fields are empty', async () => {
    const user = userEvent.setup();
    const config = makeConfig();
    renderFeedback(config);
    await openModal(user);
    await submit(user);

    expect(config.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Type is required')).toBeInTheDocument();
    expect(screen.getByText('Message is required')).toBeInTheDocument();
  });

  it('rejects invalid email input', async () => {
    const user = userEvent.setup();
    const config = makeConfig({
      fields: [{ id: 'email', label: 'Email', type: 'email' }],
    });
    renderFeedback(config);
    await openModal(user);
    await user.type(screen.getByRole('textbox', { name: 'Email' }), 'not-an-email');
    await submit(user);

    expect(config.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Email must be a valid email address')).toBeInTheDocument();
  });

  it('runs custom field validation', async () => {
    const user = userEvent.setup();
    const config = makeConfig({
      fields: [
        {
          id: 'msg',
          label: 'Message',
          type: 'textarea',
          required: true,
          validation: (v) => (v.length < 10 ? 'Too short' : null),
        },
      ],
    });
    renderFeedback(config);
    await openModal(user);
    await user.type(screen.getByRole('textbox', { name: 'Message' }), 'short');
    await submit(user);

    expect(config.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Too short')).toBeInTheDocument();
  });

  it('prefills fields with initialValue', async () => {
    const user = userEvent.setup();
    renderFeedback(
      makeConfig({
        fields: [{ id: 'msg', label: 'Message', type: 'text', initialValue: 'prefilled' }],
      })
    );
    await openModal(user);
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('prefilled');
  });
});

describe('submission', () => {
  it('calls onSubmit with formData and systemInfo, then shows success', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderFeedback(makeConfig({ onSubmit }));
    await openModal(user);
    await fillForm(user);
    await submit(user);

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0] as FeedbackPayload;
    expect(payload.formData).toEqual({ type: 'Bug', msg: 'it broke' });
    expect(payload.systemInfo?.url).toBe('http://localhost:3000/');
    expect(payload.systemInfo?.userAgent).toContain('jsdom');
    expect(payload.systemInfo?.resolution).toMatch(/^\d+x\d+$/);
    expect(payload.screenshot).toBeNull();

    expect(await screen.findByText('Thanks for your feedback!')).toBeInTheDocument();
    // Success view auto-closes after ~1.5s
    await waitFor(
      () => expect(screen.queryByText('Thanks for your feedback!')).not.toBeInTheDocument(),
      { timeout: 3000 }
    );
  });

  it('shows an error alert and keeps the modal open when onSubmit fails', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error('Network down'));
    renderFeedback(makeConfig({ onSubmit }));
    await openModal(user);
    await fillForm(user);
    await submit(user);

    expect(await screen.findByText('Network down')).toBeInTheDocument();
    expect(screen.getByText('Send Feedback')).toBeInTheDocument();
  });

  it('POSTs to submissionEndpoint when no onSubmit is provided', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    renderFeedback(
      makeConfig({ submissionEndpoint: 'https://api.test/feedback', onSubmit: undefined })
    );
    await openModal(user);
    await fillForm(user);
    await submit(user);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.test/feedback');
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body);
    expect(body.formData).toEqual({ type: 'Bug', msg: 'it broke' });
    expect(body.systemInfo.url).toBe('http://localhost:3000/');
    expect(body.submissionEndpoint).toBe('https://api.test/feedback');
  });

  it('sends submissionHeaders with the endpoint POST', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    renderFeedback(
      makeConfig({
        submissionEndpoint: 'https://api.test/feedback',
        submissionHeaders: { 'x-feedback-secret': 's3cret' },
        onSubmit: undefined,
      })
    );
    await openModal(user);
    await fillForm(user);
    await submit(user);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers['x-feedback-secret']).toBe('s3cret');
    expect(init.headers['Content-Type']).toBe('application/json');
  });

  it('attaches captured console logs to systemInfo when enabled', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderFeedback(makeConfig({ captureConsoleLogs: true, onSubmit }));

    console.warn('user-side log marker');
    await openModal(user);
    await fillForm(user);
    await submit(user);

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0] as FeedbackPayload;
    const messages = payload.systemInfo?.logs?.map((l) => l.message) ?? [];
    expect(messages.some((m) => m.includes('user-side log marker'))).toBe(true);
  });

  it('omits logs when captureConsoleLogs is disabled', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderFeedback(makeConfig({ onSubmit }));
    await openModal(user);
    await fillForm(user);
    await submit(user);

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0] as FeedbackPayload;
    expect(payload.systemInfo?.logs).toBeUndefined();
  });
});

describe('annotation flow', () => {
  it('captures, annotates, and attaches the screenshot', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    vi.mocked(html2canvas).mockResolvedValue({
      toDataURL: () => 'data:image/png;base64,fake',
    } as HTMLCanvasElement);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
      'data:image/png;base64,annotated'
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: () => {},
    } as unknown as CanvasRenderingContext2D);

    renderFeedback(makeConfig({ enableAnnotation: true, onSubmit }));
    await user.click(screen.getByText('Feedback'));

    expect(await screen.findByText('Highlight Issues')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm Annotations' }));
    expect(await screen.findByText('Send Feedback')).toBeInTheDocument();

    await fillForm(user);
    await submit(user);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0] as FeedbackPayload;
    expect(payload.screenshot).toBe('data:image/png;base64,annotated');
  });

  it('copies the annotated screenshot to the clipboard (issue #2)', async () => {
    const user = userEvent.setup();
    vi.mocked(html2canvas).mockResolvedValue({
      toDataURL: () => 'data:image/png;base64,fake',
    } as HTMLCanvasElement);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
      'data:image/png;base64,annotated'
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: () => {},
    } as unknown as CanvasRenderingContext2D);

    const writeMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { write: writeMock },
      configurable: true,
    });
    class ClipboardItemMock {
      items: unknown;
      constructor(items: unknown) {
        this.items = items;
      }
    }
    vi.stubGlobal('ClipboardItem', ClipboardItemMock);
    const fetchMock = vi.fn().mockResolvedValue({
      blob: () => Promise.resolve(new Blob(['x'], { type: 'image/png' })),
    });
    vi.stubGlobal('fetch', fetchMock);

    renderFeedback(
      makeConfig({
        enableAnnotation: true,
        submissionEndpoint: 'mailto:test@example.com',
        onSubmit: undefined,
      })
    );
    await user.click(screen.getByText('Feedback'));
    await user.click(await screen.findByRole('button', { name: 'Confirm Annotations' }));

    expect(await screen.findByText(/paste it into the email/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy screenshot' }));

    await waitFor(() => expect(writeMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith('data:image/png;base64,annotated');
    expect(await screen.findByRole('button', { name: 'Copied!' })).toBeInTheDocument();

    delete (navigator as { clipboard?: unknown }).clipboard;
  });

  it('falls back to the form when screenshot capture fails', async () => {
    const user = userEvent.setup();
    vi.mocked(html2canvas).mockRejectedValue(new Error('no canvas'));

    renderFeedback(makeConfig({ enableAnnotation: true }));
    await user.click(screen.getByText('Feedback'));
    expect(await screen.findByText('Send Feedback')).toBeInTheDocument();
  });
});

describe('mobile', () => {
  it('skips annotation on mobile even when enableAnnotation is set', async () => {
    stubMatchMedia(true);
    const user = userEvent.setup();
    renderFeedback(makeConfig({ enableAnnotation: true }));
    await user.click(screen.getByText('Feedback'));

    expect(await screen.findByText('Send Feedback')).toBeInTheDocument();
    expect(html2canvas).not.toHaveBeenCalled();
  });

  it('allows annotation on mobile when enableMobileAnnotation is true', async () => {
    stubMatchMedia(true);
    const user = userEvent.setup();
    vi.mocked(html2canvas).mockResolvedValue({
      toDataURL: () => 'data:image/png;base64,fake',
    } as HTMLCanvasElement);

    renderFeedback(makeConfig({ enableAnnotation: true, enableMobileAnnotation: true }));
    await user.click(screen.getByText('Feedback'));

    expect(await screen.findByText('Highlight Issues')).toBeInTheDocument();
  });

  it('renders a fab instead of the ribbon when mobileTrigger is fab', async () => {
    stubMatchMedia(true);
    const user = userEvent.setup();
    renderFeedback(makeConfig({ mobileTrigger: 'fab', ribbonLabel: 'REPORT' }));

    expect(screen.queryByText('REPORT')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open feedback' }));
    expect(await screen.findByText('Send Feedback')).toBeInTheDocument();
  });

  it('renders no trigger when mobileTrigger is hidden', () => {
    stubMatchMedia(true);
    renderFeedback(makeConfig({ mobileTrigger: 'hidden' }));
    expect(screen.queryByText('Feedback')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Open feedback' })).not.toBeInTheDocument();
  });

  it('keeps the ribbon on desktop when mobileTrigger is fab', () => {
    renderFeedback(makeConfig({ mobileTrigger: 'fab' }));
    expect(screen.getByText('Feedback')).toBeInTheDocument();
  });
});

describe('theme', () => {
  it('applies a dark palette to the modal when theme is dark', async () => {
    const user = userEvent.setup();
    renderFeedback(makeConfig({ theme: 'dark' }));
    await openModal(user);

    const paper = document.querySelector('.MuiModal-root .MuiBox-root');
    expect(paper).not.toBeNull();
    expect(getComputedStyle(paper!).backgroundColor).toBe('rgb(18, 18, 18)');
    // Text must follow the theme, not inherit the host page color
    const title = document.getElementById('feedback-modal-title');
    expect(getComputedStyle(title!).color).toBe('rgb(255, 255, 255)');
  });

  it('applies a light palette when theme is light', async () => {
    const user = userEvent.setup();
    renderFeedback(makeConfig({ theme: 'light' }));
    await openModal(user);

    const paper = document.querySelector('.MuiModal-root .MuiBox-root');
    expect(getComputedStyle(paper!).backgroundColor).toBe('rgb(255, 255, 255)');
    const title = document.getElementById('feedback-modal-title');
    expect(getComputedStyle(title!).color).toBe('rgba(0, 0, 0, 0.87)');
  });
});
