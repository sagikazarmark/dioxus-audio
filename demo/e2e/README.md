# Gallery browser checks

Run these commands from the repository root in `devenv shell`. Chromium
uses a simulated microphone.

```bash
just demo test                           # Build and run the Chromium suite
just demo build                          # Refresh the bundle for individual checks
just demo e2e recorder.spec.ts           # Run one test file
just demo screenshots                    # Mobile, tablet and desktop
just demo screenshots --project desktop  # Only 1440x900
```

`e2e` and `screenshots` serve `demo/dist/public` with Caddy on
`127.0.0.1:18188` (override with `PLAYWRIGHT_PORT`). Run `just demo build`
first to install dependencies and build the bundle.

To use an existing server instead, install the demo's Playwright dependencies
from the repository root, then set `PLAYWRIGHT_BASE_URL` for either recipe:

```bash
npm ci --prefix demo --ignore-scripts
PLAYWRIGHT_BASE_URL=http://127.0.0.1:8080 just demo e2e recorder.spec.ts
PLAYWRIGHT_BASE_URL=http://127.0.0.1:8080 just demo screenshots
```

Reports and traces go to `demo/build/playwright`, and full-page PNGs go
to `demo/build/screenshots` grouped by resolution.
