# Checking the hosted build locally

The hosted build (`npm run build:web` → `dist-web/`) runs on the Claude artifact platform, which provides
`window.claude` (sign-in, the shared database and the live room) and serves the character models from `/_blob/`.

- `python3 web/dev/serve.py 4173` serves `dist-web/` and maps `/_blob/<id>` back to `public/models/` (via `web/assets.json`).
- `web/dev/mock-claude.js` stands in for `window.claude`. Inject it before the page loads (for example Playwright's
  `context.add_init_script`). Pages in one browser context share its database and room.
  - `?as=u-alice` picks who you are; ids starting `visitor` can't write; `?claude=off` means no runtime at all.

Database layout and access rules: see `src/game/nammuru/platform.ts`.
