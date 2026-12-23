# Live analysis

Use `use_live_analysis` with the optional `AudioAnalyser` from an active
[recorder](recording.md) or a [graph-backed player](playback.md#enable-graph-gain-and-live-analysis).
Pass `recorder.analyser()` or `player.analyser()` to the same component:

```rust
use dioxus::prelude::*;
use dioxus_audio::analysis::{AudioAnalyser, LiveAnalysisOptions, use_live_analysis};

#[component]
fn Readings(analyser: ReadSignal<Option<AudioAnalyser>>) -> Element {
    let analysis = use_live_analysis(analyser, LiveAnalysisOptions::default());
    let Some(snapshot) = analysis() else {
        return rsx! { p { "Waiting for audio" } };
    };
    let first_bin_hz = snapshot.metadata().frequency_for_bin(1);
    let rms_level = snapshot.level();
    let samples = snapshot.time_domain().len();
    let bins = snapshot.frequency_domain().len();
    rsx! {
        p { "RMS: {rms_level:.3} over {samples} samples" }
        p { "{bins} frequency bins" }
        if let Some(hz) = first_bin_hz {
            p { "Bin 1: {hz:.1} Hz" }
        }
    }
}
```

## Distinguish silence from missing audio

The default cadence is 50 ms. `with_cadence` clamps requests to between 16 ms
and 1 s to bound polling and rendering rates. Each hook schedules independently,
suspends reads while the document is hidden, and stops on unmount. Removing or
replacing the analyser clears the snapshot to `None`. Stale work cannot
publish into the replacement.

An `AudioAnalyser` is a weak owner handle: retaining it does not keep its audio
graph alive. `is_available()`, `try_read()`, and `try_level()` report
unavailability when its source is detached, its owner degrades, or its owner is
cleaned up. Convenience `read()` and `level()` retain their empty/zero fallback;
use the `try_` methods whenever valid silence must be distinguished from an
unavailable source. The hook clears its snapshot while a stable handle is
unavailable and resumes when the graph-backed player attaches another eligible
source to that same analyser.

## Interpret a snapshot

Time-domain values are byte-quantized amplitudes normalized to `-1.0..=1.0`.
Frequency-domain values are byte-quantized magnitudes normalized to
`0.0..=1.0`. `AnalysisMetadata` supplies the effective graph sample rate,
fast Fourier transform (FFT) size, bin count and frequency mapping, decibel
range, and smoothing constant needed to interpret them.

`snapshot.level()` is normalized root mean square (RMS) amplitude over that
snapshot's FFT-sized time-domain window. It does not measure peak amplitude,
perceived loudness, sound pressure level, or audibility after mute and gain.

## Display live values

`LiveWaveform`, `SpectrumVisualizer`, and `LevelMeter` use the same bounded
scheduling behavior while collecting only the values each presentation needs.
Their changing values are not live-region announcements. See the
[visualizer examples](../demo/src/examples/visualizers.rs).
