# dioxus-audio demo

**Record a clip, watch its waveform and play it back with [dioxus-audio](../README.md).**

Recording needs microphone permission. To explore without a microphone,
start with the [waveform range selector](https://audio-demo.dioxus.cc/waveforms).

[Live demo](https://audio-demo.dioxus.cc/) · [Project](../README.md) · [Documentation](../docs/README.md) · [API reference](https://docs.rs/dioxus-audio/0.3.0/dioxus_audio/)

[![Mono and stereo waveforms, a compact preview and a selected time range](../docs/images/preview.png)](https://audio-demo.dioxus.cc/waveforms)

## Try it

1. Open [Record and review](https://audio-demo.dioxus.cc/recorder).
2. Select **Start recording** and allow microphone access when prompted.
3. Speak for a few seconds. Watch the waveform and spectrum change with your voice.
4. Select **Stop recording**. When **Recording ready** appears, use the player to listen back.
5. Switch to **Source** to see how the recording reaches the player. Return to **Demo** to keep experimenting.

## Examples

| Example | What to try | Source |
|---|---|---|
| [Record and review](https://audio-demo.dioxus.cc/recorder) | Pause and resume a recording, then replay it | [Rust](src/examples/recorder.rs) |
| [Playback](https://audio-demo.dioxus.cc/playback) | Load a clip on demand and seek through it | [Rust](src/examples/playback.rs) |
| [URL playback](https://audio-demo.dioxus.cc/playback-source) | Compare local and remote media sources | [Rust](src/examples/playback.rs) |
| [Graph playback](https://audio-demo.dioxus.cc/graph-playback) | Change the gain and compare what you hear with the analysis before gain | [Rust](src/examples/playback.rs) |
| [Audio inputs](https://audio-demo.dioxus.cc/devices) | Grant permission and check which microphones appear | [Rust](src/examples/devices.rs) |
| [Live analysis](https://audio-demo.dioxus.cc/visualizers) | Compare the waveform and level meter with the numerical readings | [Visualizers](src/examples/visualizers.rs) · [Readings](src/examples/live_analysis.rs) |
| [Waveforms](https://audio-demo.dioxus.cc/waveforms) | Adjust the selected range and check its timestamps | [Rust](src/examples/waveforms.rs) |
| [Analysis helpers](https://audio-demo.dioxus.cc/analysis) | See how sample data becomes peaks and levels | [Rust](src/examples/analysis.rs) |
| [Decoding](https://audio-demo.dioxus.cc/decoding) | Decode audio and inspect its channels | [Rust](src/examples/decoding.rs) |
| [Styles](https://audio-demo.dioxus.cc/styles) | Compare an app-wide palette with overrides on one player | [Examples](src/examples/styles/) |

## Run locally

Install [devenv](https://devenv.sh/getting-started/) and run this from the
repository root:

```bash
devenv up demo:serve
```

Open the address printed by `dx` (the first free port starting at 8080).
Visit `/recorder` to try the same recording flow.

## Troubleshooting

| Problem | Solution |
|---|---|
| The browser never offers microphone access | Use HTTPS or a loopback address such as `localhost` or `127.0.0.1`. Check the site's microphone permission. |
| The meter stays flat | Check the selected input on the [devices page](https://audio-demo.dioxus.cc/devices) and make sure the microphone is unmuted. |

## Further reading

- [Add a recorder to your app](../README.md#quick-start)
- [Save a recording or process chunks](../docs/recording.md)
- [Customize the controls](../docs/styles.md)
