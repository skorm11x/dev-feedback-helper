# Changelog

All notable changes to `@skorm11x/dev-feedback-banner` are documented here.
Format loosely follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
this project uses [SemVer](https://semver.org/).

## [0.4.0] - 2026-12-21

### Added

- **Mobile support**: modal becomes a full-screen `dvh` sheet below `mobileBreakpoint` (default 768px); trigger offsets respect `env(safe-area-inset-*)` (notch/home-indicator safe)
- `mobileTrigger: 'ribbon' | 'fab' | 'hidden'` — pick what renders on small viewports
- `enableMobileAnnotation` — screenshot capture/annotation now skips on mobile by default (html2canvas is slow/memory-heavy on phones); opt back in per project
- `submissionHeaders` — extra headers on the `submissionEndpoint` POST (e.g. `x-feedback-secret` for a serverless backend)
- `ribbonZIndex` — configurable trigger stacking (default 1200)
- **Copy screenshot to clipboard** button on the form when a screenshot exists (fixes [#2](https://github.com/skorm11x/dev-feedback-helper/issues/2)) — for `mailto:` flows where email bodies can't embed images, and pasting into issues/Slack generally
- Companion backend repo `dev-feedback-github-endpoint`: Vercel function routing submissions to GitHub issues + Projects board columns

### Internal

- Tests split into `tests/unit` (jsdom) and `tests/e2e` (real Chrome via puppeteer-core) vitest projects
- knip dead-code check, husky pre-commit (lint-staged) + pre-push hooks
- CI: knip step, coverage, build step, Ubuntu + macOS matrix

## [0.3.1] - 2026-12-02

Maintenance release (CI Node 22/24 matrix, docs).

## [0.3.0] - 2026-12-02

### Added

- Light/dark/auto `theme` for the feedback UI (`prefers-color-scheme` on `auto`)
- `captureConsoleLogs` + `maxCapturedLogs` — rolling console buffer attached to `systemInfo.logs`
- Configurable `keyboardShortcut` / `enableKeyboard`

## [0.1.2] - 2026-02-20 / [0.1.1] - 2026-02-19 / [0.1.0]

Initial releases: corner ribbon, screenshot capture + annotation, configurable fields with validation, `mailto:`/HTTP/`onSubmit` submission paths, system info capture.
