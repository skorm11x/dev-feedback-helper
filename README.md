# dev-feedback-banner

[![npm version](https://img.shields.io/npm/v/%40skorm11x%2Fdev-feedback-banner)](https://www.npmjs.com/package/@skorm11x/dev-feedback-banner)
[![CI](https://github.com/skorm11x/dev-feedback-helper/actions/workflows/ci.yml/badge.svg)](https://github.com/skorm11x/dev-feedback-helper/actions/workflows/ci.yml)
[![npm downloads](https://img.shields.io/npm/dm/%40skorm11x%2Fdev-feedback-banner)](https://www.npmjs.com/package/@skorm11x/dev-feedback-banner)
[![license](https://img.shields.io/npm/l/%40skorm11x%2Fdev-feedback-banner)](LICENSE)

Simple feedback widget in the form of a banner. Lets testers and limited users annotate screenshots of issues and submit via simple email or API.
The intention is lightweight alpha/beta testing and feature branch testing.

## Features

- Sticky ribbon with customizable location
- Built in optional screenshot capture and annotation (drawing)
- Customizable form fields with required checks, initial values, and custom validation
- Email integration via `mailto:` endpoints, with one-click **copy screenshot to clipboard** so testers can paste annotated shots into the email draft (email bodies can't embed images)
- API integration via HTTP `POST`, or bring your own `onSubmit` handler
- Automatic capture of system info (URL, user agent, resolution, timestamp)
- Optional console log capture attached to submissions
- Light/dark/auto theme for the feedback UI
- Customizable keyboard shortcut to trigger

![demo](docs/dev-feedback-banner.gif)

## Getting started

```
npm i @skorm11x/dev-feedback-banner
```

Wrap your app in `FeedbackProvider`. With only a `submissionEndpoint` set, submissions are handled for you: `mailto:` endpoints open the user's email client with a pre-filled message, and HTTP(S) endpoints receive the payload as a JSON `POST`.

```tsx
import { FeedbackProvider, type FeedbackConfig } from '@skorm11x/dev-feedback-banner';

const config: FeedbackConfig = {
  position: 'top-left',
  primaryColor: '#10b981',
  enableAnnotation: true,
  submissionEndpoint: 'https://api.yourcompany.com/feedback',
  fields: [
    {
      id: 'type',
      label: 'Issue Type',
      type: 'select',
      options: ['Bug', 'UI', 'Feature'],
      required: true,
    },
    { id: 'msg', label: 'Message', type: 'textarea', required: true },
  ],
};

function App() {
  return (
    <FeedbackProvider config={config}>
      <div>Your app content</div>
    </FeedbackProvider>
  );
}
```

For full control, provide `onSubmit` — it receives the complete `FeedbackPayload` including the annotated screenshot and system info:

```tsx
const config: FeedbackConfig = {
  fields: [{ id: 'msg', label: 'Message', type: 'textarea', required: true }],
  onSubmit: async (payload: FeedbackPayload) => {
    await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },
};
```

## Theming

The feedback UI — modal, form fields, annotation canvas — follows the `theme` option. The host page is never restyled.

```tsx
const config: FeedbackConfig = {
  theme: 'dark', // 'light' | 'dark' | 'auto'
  primaryColor: '#7c3aed', // tints buttons, accents, and the drawing color
  // ...
};
```

- `'auto'` (the default) resolves `prefers-color-scheme` each time the modal opens, so OS theme changes are picked up.
- `primaryColor` feeds the MUI palette's primary color, so buttons and accents adapt to light/dark automatically.
- The corner ribbon always uses `primaryColor`, independent of `theme`.

![dark theme](docs/dark_theme.png)

## Mobile behavior

The widget adapts on viewports at or below `mobileBreakpoint` (default 768px):

- The modal becomes a full-screen sheet (`dvh` units, safe-area padding) — no clipped content under iOS Safari's toolbar, and it survives the virtual keyboard.
- Screenshot annotation is **skipped by default** (`enableMobileAnnotation: false`): `html2canvas` is slow and memory-heavy on phones. Mobile users go straight to the form. Opt back in per-project if you need it.
- `mobileTrigger: 'ribbon' | 'fab' | 'hidden'` picks what renders on small screens — keep the corner ribbon, swap to a compact circular button, or render nothing.
- The trigger offsets include `env(safe-area-inset-*)`, so it stays clear of notches and home indicators. `ribbonZIndex` (default 1200) is configurable if it collides with your app's overlays.

## Sending feedback to GitHub Projects

Pair `submissionEndpoint` with [dev-feedback-github-endpoint](../dev-feedback-github-endpoint) — a configurable Vercel function that turns submissions into GitHub issues on a Projects board (labels/status column routed by field combinations):

```tsx
const config: FeedbackConfig = {
  submissionEndpoint: 'https://your-endpoint.vercel.app/api/feedback',
  submissionHeaders: { 'x-feedback-secret': 'shared-secret-if-configured' },
  fields: [
    { id: 'type', label: 'Type', type: 'select', options: ['Bug', 'Feature'], required: true },
    { id: 'msg', label: 'Message', type: 'textarea', required: true },
  ],
};
```

## Console log capture

Set `captureConsoleLogs: true` to record `console.log/info/warn/error/debug` calls while the provider is mounted. The most recent entries (a rolling buffer of `maxCapturedLogs`, default 100) are attached to `payload.systemInfo.logs` on submission — handy for diagnosing bug reports without asking users to describe console output.

## Config reference

| Option                   | Type                                                           | Default          | Description                                                   |
| ------------------------ | -------------------------------------------------------------- | ---------------- | ------------------------------------------------------------- |
| `fields`                 | `FeedbackField[]`                                              | —                | Form fields to render (required)                              |
| `onSubmit`               | `(payload) => void \| Promise<void>`                           | —                | Custom submit handler; overrides `submissionEndpoint`         |
| `submissionEndpoint`     | `string`                                                       | —                | `mailto:` or HTTP(S) URL used when `onSubmit` is absent       |
| `submissionHeaders`      | `Record<string, string>`                                       | —                | Extra headers for the endpoint POST (e.g. auth token)         |
| `position`               | `'top-right' \| 'top-left' \| 'bottom-right' \| 'bottom-left'` | `'top-right'`    | Ribbon corner                                                 |
| `primaryColor`           | `string`                                                       | `'#dc2626'`      | Ribbon / accent color                                         |
| `ribbonLabel`            | `string`                                                       | `'Feedback'`     | Ribbon text                                                   |
| `modalTitle`             | `string`                                                       | —                | Fixed modal title (otherwise per-stage titles are used)       |
| `enableAnnotation`       | `boolean`                                                      | `false`          | Capture a screenshot and let users draw on it                 |
| `enableKeyboard`         | `boolean`                                                      | `true`           | Enable the keyboard shortcut                                  |
| `keyboardShortcut`       | `string`                                                       | `'ctrl+shift+f'` | e.g. `'cmd+shift+b'`, `'ctrl+alt+u'`                          |
| `theme`                  | `'light' \| 'dark' \| 'auto'`                                  | `'auto'`         | Palette mode; `'auto'` follows `prefers-color-scheme`         |
| `ribbonZIndex`           | `number`                                                       | `1200`           | z-index of the fixed trigger (stays under MUI modals at 1300) |
| `mobileBreakpoint`       | `number`                                                       | `768`            | Viewport width (px) at/below which mobile behavior applies    |
| `mobileTrigger`          | `'ribbon' \| 'fab' \| 'hidden'`                                | `'ribbon'`       | Trigger rendered on mobile viewports                          |
| `enableMobileAnnotation` | `boolean`                                                      | `false`          | Allow screenshot annotation on mobile viewports               |
| `captureConsoleLogs`     | `boolean`                                                      | `false`          | Record `console.*` calls and attach them to `systemInfo.logs` |
| `maxCapturedLogs`        | `number`                                                       | `100`            | Size of the rolling log buffer                                |

### `FeedbackField`

| Option         | Type                                           | Description                                            |
| -------------- | ---------------------------------------------- | ------------------------------------------------------ |
| `id`           | `string`                                       | Key used in `payload.formData`                         |
| `label`        | `string`                                       | Field label                                            |
| `type`         | `'text' \| 'textarea' \| 'select' \| 'email'`  | Input kind                                             |
| `options`      | `string[]`                                     | Required when `type` is `'select'`                     |
| `required`     | `boolean`                                      | Blocks submission when empty                           |
| `placeholder`  | `string`                                       | Input placeholder                                      |
| `initialValue` | `string`                                       | Pre-filled value                                       |
| `validation`   | `(value: string) => string \| boolean \| null` | Return an error message or `false` to block submission |

### `FeedbackPayload`

```ts
interface FeedbackPayload {
  formData: Record<string, string>;
  submissionEndpoint?: string;
  screenshot?: string | null; // base64 PNG, present when enableAnnotation is on
  systemInfo?: {
    url: string;
    userAgent: string;
    resolution: string;
    timestamp: string;
    logs?: Array<{
      level: 'log' | 'info' | 'warn' | 'error' | 'debug';
      message: string;
      timestamp: string;
    }>;
  };
}
```

`systemInfo.logs` is only present when `captureConsoleLogs` is enabled. Arguments are serialized safely (`Error` objects keep their stack, circular objects degrade to strings).

## Development

```
npm run lint          # eslint
npm run type-check    # tsc --noEmit
npm run knip          # dead code / unused dependency check
npm test              # vitest — unit + e2e projects
npm run test:unit     # jsdom component/util tests only
npm run test:e2e      # real-Chrome end-to-end (needs Chrome or CHROME_PATH)
npm run build         # tsup → dist/
npm run docs:screenshots  # regenerate docs/ images (needs Chrome + ffmpeg)
```

Tests are split into vitest projects: `tests/unit/` (jsdom — components, utils, theme) and `tests/e2e/` (real Chrome via `puppeteer-core` against the example app; submissions are stubbed, so it runs offline and skips entirely when no Chrome binary is found). CI runners ship Chrome, so e2e runs there too.

Git hooks (husky): `pre-commit` runs lint-staged (eslint --fix + prettier on staged files); `pre-push` runs type-check + unit tests.

Check out the example under `/example`. It resolves the package name to `../src` via Vite/TS aliases so it always exercises the local source; published consumers just `npm i @skorm11x/dev-feedback-banner`.

See [CHANGELOG.md](CHANGELOG.md) for release history and [CONTRIBUTING.md](CONTRIBUTING.md) for dev setup, hooks, and the release process (tag-triggered npm publish with provenance).

![example-overview](docs/example_overview.png)

## Credits

- MUI
- html2canvas
- tsup
