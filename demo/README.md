# dioxus-audio demo

A docs-by-example gallery for `dioxus-audio`.

## Run locally

From the repository root, start the Dioxus dev server and CSS watcher together:

```bash
devenv up demo:serve
```

Open the URL printed by `dx` (the first free port starting at 8080).
Microphone access requires HTTPS or a loopback address such as `localhost`
or `127.0.0.1`.

The [demo environment](_devenv.nix) supplies npm, `dx`, `wasm-bindgen`,
Caddy and Playwright's browsers. The `demo:assets` task installs the locked
npm dependencies and compiles `src/style.css` to `build/style.css` with
Tailwind and daisyUI.

## Build and test

Run these commands from the repository root in `devenv shell`, or omit `demo`
when working in this directory:

```bash
just demo test                           # build, package and run the Chromium suite
just demo build                          # package the site for Cloudflare
just demo e2e recorder.spec.ts           # rerun one test file against the build
just demo screenshots                    # mobile, tablet and desktop
just demo screenshots --project desktop  # only 1440x900
```

`e2e` and `screenshots` serve the existing `dist/public` release bundle with
Caddy on `127.0.0.1:18188` (override with `PLAYWRIGHT_PORT`). Run
`just demo build` first, or set `PLAYWRIGHT_BASE_URL` to use an existing
server. Chromium uses a simulated microphone. Reports and traces go to
`build/playwright`, and full-page PNGs go to `build/screenshots` grouped
by resolution.

## Deployment

`just demo bundle` builds the static site. `just demo build` also packages
it in `.cloudflare/output/v1` using the Cloudflare CLI. The
[Deploy workflow](../.github/workflows/deploy.yaml) authenticates via
Cloudflare STS with the repository's `ci.deploy` scope. It deploys `main`
to [audio-demo.dioxus.cc](https://audio-demo.dioxus.cc/) and posts a
`pr-<number>` preview for eligible pull requests.

## Project layout

- `src/examples/` contains the small runnable components shown in the gallery.
- `src/pages/` adds explanation and quotes each example's exact source.
- `src/components/` contains the responsive shell and documentation UI.
- `snippets/` contains non-compiled quick-start source shown on the overview.

The gallery covers the end-to-end recorder and player flow, input discovery,
live visualizers, waveform components, and platform-independent analysis
helpers.
