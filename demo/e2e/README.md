# Gallery browser checks

Run these commands from the repository root in `devenv shell`. Chromium
uses a simulated microphone.

```bash
just demo build
just demo e2e-production
just demo e2e-production recorder.spec.ts
DEMO_PRODUCTION=1 just demo screenshots
DEMO_PRODUCTION=1 just demo screenshots --project desktop
```

The production checks serve `demo/dist/public` with Caddy on
`127.0.0.1:18188` (override with `PLAYWRIGHT_PORT`). Run `just demo build`
first to install dependencies and build the bundle.

For development, `e2e` and `screenshots` use the running `dx serve` app
at `PLAYWRIGHT_BASE_URL` and wait for Dioxus to finish building:

```bash
devenv up -d demo:serve
just demo e2e recorder.spec.ts
just demo screenshots
devenv down
```

Reports and traces go to `demo/build/playwright`, and full-page PNGs go
to `demo/build/screenshots` grouped by resolution.
