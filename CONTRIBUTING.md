# Contributing

## Setup

```bash
npm ci                 # installs deps + husky hooks (via prepare script)
npm --prefix example ci  # needed for the e2e tests
```

## Verify changes

```bash
npm run lint           # eslint
npm run type-check     # tsc --noEmit
npm run knip           # unused code/deps — keep clean
npm run test:unit      # jsdom tests (fast, always runnable)
npm run test:e2e       # real Chrome; skips when no binary (set CHROME_PATH)
npm run format:check   # prettier — CI gate
npm run build          # tsup → dist/
```

Git hooks: `pre-commit` runs lint-staged (eslint --fix + prettier on staged files), `pre-push` runs type-check + unit tests.

## Tests

- `tests/unit/` — jsdom component/util tests (vitest `unit` project). MatchMedia is stubbed in `tests/unit/setup.ts`; use `stubMatchMedia(true)` to simulate mobile.
- `tests/e2e/` — real-Chrome tests via `puppeteer-core` against the example app (`vite` dev server on port 5198). Submissions to `httpbin.org` are intercepted, so no network is needed.
- Prefer adding a unit test for every behavior change; e2e for cross-stage UI flows.

## Commits & PRs

- Conventional-commit style subjects (`feat:`, `fix:`, `chore:`, `docs:`, `ci:`), body explains the _why_.
- Use the repo's configured git identity; no AI co-author/generated-with trailers (see `AGENTS.md`).
- PRs get the checklist template — fill in the test plan.

## Releasing

1. `npm run lint && npm run type-check && npm run knip && npm test` — all green.
2. Update `CHANGELOG.md`.
3. `npm version minor|patch` — bumps package.json, commits, tags `vX.Y.Z`.
4. `git push --follow-tags` — the `v*` tag triggers `.github/workflows/release.yml`, which verifies and runs `npm publish --provenance --access public`.
   - Requires the `NPM_TOKEN` repo secret (granular npm token scoped to the package).
   - Manual fallback: `npm publish --access public` locally.

## Companion repo

[dev-feedback-github-endpoint](../dev-feedback-github-endpoint) — the optional Vercel backend that files submissions as GitHub issues on a Projects board. The banner's `submissionEndpoint` + `submissionHeaders` are the contract; keep both repos' docs in sync when the payload shape changes.
