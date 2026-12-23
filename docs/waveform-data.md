# Waveform data

For a compact [recording](recording.md) preview, use `WaveformPreview`.
It normalizes each non-empty waveform against its own loudest peak, with a
quiet-signal floor. Use it to compare shapes, not absolute loudness.

## Render a timeline

`WaveformData` is an immutable, cheap-to-clone snapshot for duration-aware
waveforms. A snapshot has one amplitude mode, one channel count, and one or more
resolutions ordered from finest to coarsest. Construction consumes flat
channel-major buffers and rejects invalid spans, coverage, channel alignment,
and amplitudes rather than repairing them.

```rust
use std::time::Duration;

use dioxus::prelude::*;
use dioxus_audio::components::Waveform;
use dioxus_audio::waveform::WaveformData;

#[component]
fn RecordedWaveform() -> Element {
    let data = WaveformData::from_peaks(
        Duration::from_secs(4),
        vec![12, 48, 180, 255, 160, 52, 24, 8],
    )
    .expect("positive duration and nonempty peaks");

    rsx! {
        Waveform {
            data,
            bucket_budget: 256,
            label: "Recorded waveform",
        }
    }
}
```

Use `from_magnitudes` for normalized values in `0.0..=1.0` and
`from_signed_envelopes` for ordered minimum/maximum pairs in `-1.0..=1.0`.
`from_peaks` creates one evenly spaced mono magnitude resolution; this conversion
loses the original cadence, channel structure, and sign information.

`WaveformData::select` accepts a half-open source-time range and a per-channel
bucket budget. It returns the finest fitting stored resolution, or the coarsest
resolution when none fit, as borrowed channel slices without copying buckets.
Clone and equality use shared snapshot identity, so independently reconstructed
data intentionally counts as changed.

## Pan, zoom, and follow playback

For long sources, create a `WaveformViewportController` with
`use_waveform_viewport` and pass it to `NavigableWaveform`. The controller
exposes the total duration and positive visible source-time range, plus clamped
`pan`, `show_range`, `reset`, and explicit-anchor `zoom` commands. It also
exposes `is_following`, `follow_playback`, and `resume_follow`. Following keeps
the playhead inside a 15–75% safe zone and moves it toward 25% only after it leaves
that zone. Manual pan, zoom, reset, show-range, and overview movement disable
following until `resume_follow` is called. The composed component provides
native pan, zoom, reset, resume-follow, and optional fixed-span overview controls
with visible source-time text.

`use_waveform_viewport` takes its duration at mount. The one-item `for` loop
lets Dioxus 0.7 compare keys even though only one episode is visible. Key the
child that owns the hook by the exact duration so a change remounts it before
`NavigableWaveform` checks that the durations match.

```rust
use std::time::Duration;

use dioxus::prelude::*;
use dioxus_audio::components::NavigableWaveform;
use dioxus_audio::playback::AudioPlayerController;
use dioxus_audio::waveform::{WaveformData, use_waveform_viewport};

#[component]
fn Episode(data: WaveformData, player: AudioPlayerController) -> Element {
    let duration_ns = data.duration().as_nanos();
    rsx! {
        for data in [data] {
            EpisodeViewport { key: "{duration_ns}", data, player }
        }
    }
}

#[component]
fn EpisodeViewport(data: WaveformData, player: AudioPlayerController) -> Element {
    let viewport = use_waveform_viewport(
        data.duration(),
        Some(Duration::from_secs(60)..Duration::from_secs(120)),
    );

    rsx! {
        NavigableWaveform {
            data,
            controller: viewport,
            playback: player,
            fallback_bucket_budget: 512,
            label: "Episode waveform",
        }
    }
}
```

`NavigableWaveform` uses the fallback budget for server rendering and the first
client render. Dioxus resize observation then derives a budget from measured CSS
width with pixel density capped at 2x and a maximum of 4,096 buckets per
channel. It selects only the intersecting borrowed range and renders one compact,
amplitude-mode-aware SVG path per channel. A sparse resolution ladder can still
make the coarsest stored level exceed the requested budget; applications should
include a suitably coarse long-form level when bounded geometry matters.

When an `AudioPlayerController` is supplied, the component presents its visible
playhead separately from SVG geometry and follows only playable, duration-bound
positions. Position-only updates therefore do not rebuild channel paths. Zoom
buttons anchor at a visible followed playhead and otherwise use the viewport
center. Viewport movement is immediate rather than animated, so the same stable
controls and visible range text remain the complete reduced-motion keyboard path.

## Edit a selection

`InteractiveWaveform` combines `WaveformData`, an `AudioPlayerController`, and
one controlled `WaveformSelection`. Playback position, selection start, and
selection end remain independently named native sliders. Arrow keys use the
configurable fine source-time step, Page Up and Page Down use the coarse step,
and Home and End honor each control's valid bounds. Selection handles may meet
but do not cross or exchange identity.

Pointer movement is shown as an internal draft. A handle drag commits one
selection update on release, while a track click seeks immediately.
Committed handle edits atomically retarget [bounded playback](playback.md#play-a-selection);
draft movement does not issue transport commands. A collapsed or otherwise
unplayable committed selection cancels the old enforcement rather than leaving
it attached to selection state that is no longer visible.
Waveform duration determines rendering and selection bounds; a seek is capped
by the controller's authoritative positive playback duration. Continuously
changing position and drafts are not live-region announcements, so native
slider feedback remains the continuous assistive signal.

## Process peaks and samples

The `analysis` module also works outside a browser. `peak_amplitude` measures
the maximum distance from unsigned Web Audio silence (128) and normalizes it
to a byte. `downsample_peaks` keeps the maximum in each source window.

To copy a selection from interleaved PCM, use `trim_interleaved_pcm`. It
clamps the selection to the duration and rounds out to whole channel frames.
[Decoded audio](decoded-audio.md) stores channels separately; do not treat
its planar samples as interleaved. See the [analysis example](../demo/src/examples/analysis.rs).
