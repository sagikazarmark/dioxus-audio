# dioxus-audio

[![CI](https://img.shields.io/github/actions/workflow/status/sagikazarmark/dioxus-audio/ci.yaml?style=flat-square&label=CI)](https://github.com/sagikazarmark/dioxus-audio/actions/workflows/ci.yaml)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/sagikazarmark/dioxus-audio/badge?style=flat-square)](https://securityscorecards.dev/viewer/?uri=github.com/sagikazarmark/dioxus-audio)
[![crates.io](https://img.shields.io/crates/v/dioxus-audio?style=flat-square)](https://crates.io/crates/dioxus-audio)
[![docs.rs](https://img.shields.io/docsrs/dioxus-audio?style=flat-square)](https://docs.rs/dioxus-audio)
[![Rust version](https://img.shields.io/crates/msrv/dioxus-audio?style=flat-square)](https://crates.io/crates/dioxus-audio)

**Record, play, and visualize audio in Dioxus web apps.**

Build a voice recorder or podcast player with ready-made controls, or use the
same reactive hooks to design your own interface. Capture and playback use
browser APIs. Microphone access requires a secure context and user permission.

[Live demo](https://audio-demo.dioxus.cc/) · [Examples](demo/README.md#examples) · [Documentation](docs/README.md) · [API reference](https://docs.rs/dioxus-audio/0.2.1/dioxus_audio/)

[![Audio waveforms showing mono peaks, a stereo envelope, a compact preview, and a selected time range](docs/images/preview.png)](https://audio-demo.dioxus.cc/waveforms)

## Features

- 🎙️ **Recording** — Choose a microphone or supply a media stream, pause capture, and receive ordered chunks alongside the finished recording.
- 🎧 **Playback** — Play in-memory audio or try URLs in order, change speed, and loop a track or a selection.
- 📊 **Live analysis** — Show a waveform, spectrum, or level meter from a recorder or Web Audio player, even when playback is muted.
- 🔎 **Waveform navigation** — Pan, zoom, follow playback, and edit a selection with a pointer or keyboard.
- 🎼 **Sample processing** — Decode complete files into separate channels, reduce peaks, and trim sample ranges.
- 🎨 **Composable controls** — Combine native controls and status announcements without adding a CSS framework.

## Quick start

Use Rust 1.92 or newer, the Dioxus 0.7 CLI (`dx`), and a browser with
`getUserMedia`, `MediaRecorder`, and Web Audio support. Serve the app over
HTTPS or on a loopback address such as `localhost` or `127.0.0.1`.

Create a web app:

```bash
rustup target add wasm32-unknown-unknown
cargo new --bin voice-notes
cd voice-notes
cargo add dioxus@0.7 --features web
cargo add dioxus-audio@0.2.1
```

Replace `src/main.rs` with this recorder:

```rust
use dioxus::prelude::*;
use dioxus_audio::components::{
    AudioInputSelector, AudioStyles, LiveWaveform, RecorderClearButton, RecorderControls,
};
use dioxus_audio::devices::use_audio_input_devices;
use dioxus_audio::recorder::{RecorderOptions, RecorderStatus, use_audio_recorder};

fn main() {
    dioxus::launch(App);
}

#[component]
fn App() -> Element {
    let devices = use_audio_input_devices();
    let recorder = use_audio_recorder(RecorderOptions::default(), devices.selected().into());

    rsx! {
        AudioStyles {}
        AudioInputSelector { devices }
        LiveWaveform { analyser: recorder.analyser() }
        RecorderControls { recorder }
        if let RecorderStatus::Failed(error) = recorder.status()() {
            p { role: "alert", "{error}" }
        }
        if recorder.completed().read().is_some() {
            p { "Recording complete" }
            RecorderClearButton { recorder }
        }
    }
}
```

Start the dev server:

```bash
dx serve --platform web
```

Open the local URL printed by `dx`. Press the microphone button, allow access,
and speak to see the waveform move. Press stop to see **Recording complete**.
The clip stays in memory. [Save it](docs/recording.md#keep-the-finished-recording)
or clear it to record again.

## Examples

Try the [interactive demo](https://audio-demo.dioxus.cc/), [run it locally](demo/README.md#run-locally),
or follow the [recorder example](demo/src/examples/recorder.rs) from microphone
selection to playback of the finished recording.

## Documentation

| I want to… | Start here |
|---|---|
| Choose an input, reuse a stream, or receive chunks | [Recording](docs/recording.md) |
| Load audio, build controls, or loop a selection | [Playback](docs/playback.md) |
| Interpret waveform, spectrum, and level readings | [Live analysis](docs/live-analysis.md) |
| Read decoded samples and limit memory use | [Decoded audio](docs/decoded-audio.md) |
| Display a waveform, zoom in, and select a range | [Waveform data](docs/waveform-data.md) |
| Theme the controls | [Styles](docs/styles.md) |

See the [documentation index](docs/README.md) for examples and the
[glossary](CONTEXT.md) for the public audio terminology.

## Platform support

| Platform | Support | Notes |
|---|---|---|
| Browser (`wasm32-unknown-unknown`) | Supported | Playback uses HTML media elements. Live analysis and decoding require Web Audio. [Chromium tests](demo/e2e/) use a simulated microphone. |
| Native and server rendering | Supported | Pure analysis and visual components work without browser APIs. [Rendering tests](tests/components.rs) cover the initial UI. |
| Native audio I/O and decoding | Unsupported | Device discovery reports `DeviceListStatus::Unsupported`. Recording and playback report `AudioErrorKind::UnsupportedPlatform`; decoding returns `DecodeErrorKind::UnsupportedPlatform`. |

For hydration, server and browser hooks start in the same neutral state.
On unsupported targets the first client effect reports the limitation;
commands still return errors. Browser and OS policies govern permission
prompts, device labels, available MIME types, and background capture.

## Compatibility

This checkout and quick start target `dioxus-audio` 0.2.1 and Dioxus 0.7.
The badges track the latest release. For the newer 0.3 series, see the
[0.3.0 API reference](https://docs.rs/dioxus-audio/0.3.0/dioxus_audio/).

## Styles

Load the scoped CSS once near the application root, as in the quick start.
The components need no Tailwind or daisyUI build step.

```rust
use dioxus::prelude::*;
use dioxus_audio::components::AudioStyles;

fn App() -> Element {
    rsx! {
        AudioStyles {}
        // application UI
    }
}
```

Stable package custom properties inherit, so applications can set them on an
ancestor for app-wide styling or on a local wrapper for per-instance styling.
When values are omitted, components can follow an installed daisyUI theme and
otherwise use standalone defaults; daisyUI is optional.

See the [style customization guide](https://audio-demo.dioxus.cc/styles) for
complete recipes and the public token reference.

## License

Licensed under either of

- Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE) or <https://www.apache.org/licenses/LICENSE-2.0>)
- MIT license ([LICENSE-MIT](LICENSE-MIT) or <https://opensource.org/licenses/MIT>)

at your option.

### Contribution

Unless you explicitly state otherwise, any contribution intentionally submitted
for inclusion in the work by you, as defined in the Apache-2.0 license, shall be
dual licensed as above, without any additional terms or conditions.
