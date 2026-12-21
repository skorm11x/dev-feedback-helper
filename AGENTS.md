# Agent notes

## Commit conventions

- Use the repo's configured git identity — do **not** pass `-c user.name/user.email` overrides or AI co-author lines.
- No `Generated with …` or `Co-Authored-By` trailers in commit messages.
- Concise subject + body explaining the _why_; existing history uses conventional-commit prefixes (`feat:`, `fix:`, `chore:`, `docs:`, `ci:`).

## Verification

- `npm run lint && npm run type-check && npm run test:unit` — always
- `npm run test:e2e` — when a Chrome binary exists (or `CHROME_PATH` set); skips otherwise
- `npm run knip` — keep the unused-code/dependency check clean
- `npm run format:check` — CI gate
