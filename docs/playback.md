# Playback

## Play a recording

Pass a [finished recording](recording.md#keep-the-finished-recording) to
this component. With an empty source, pressing play calls `on_request_audio`.
Supply the encoded `AudioData` then, or load it from your store and set the
source when the bytes arrive. Mount [the stylesheet](../README.md#styles)
once in the parent app.

```rust
use dioxus::prelude::*;
use dioxus_audio::RecordedAudio;
use dioxus_audio::components::AudioPlayer;
use dioxus_audio::playback::PlaybackSource;

#[component]
fn Player(clip: ReadSignal<RecordedAudio>) -> Element {
    let mut source = use_signal(|| None::<PlaybackSource>);

    use_effect(move || {
        // Subscribe to clip changes without copying the recording.
        let _ = clip.read();
        source.set(None);
    });

    rsx! {
        AudioPlayer {
            source,
            duration_secs: clip.read().duration.as_secs_f64(),
            on_request_audio: move |_| {
                source.set(Some(clip.read().audio.clone().into()));
            },
        }
    }
}
```

Replacing `clip` clears the old source. The next press of Play supplies the
new recording, even when both recordings have the same duration.
The player creates and revokes browser object URLs for `AudioData` as its
source changes. Changing the playback rate does not reload the source or
reset its position.

## Load a URL or try alternatives

For URL-addressable media, construct one alternative or a non-empty ordered set.
Each alternative is validated and can carry an optional media-type hint. Relative
URLs are accepted; validation does not claim that a resource exists or that the
browser can decode it.

```rust
use dioxus_audio::AudioError;
use dioxus_audio::playback::{
    PlaybackLoadingPolicy, PlaybackSource, PlaybackSourceAlternative,
};

fn episode() -> Result<PlaybackSource, AudioError> {
    let alternative = PlaybackSourceAlternative::new("/media/episode.mp3")?
        .with_media_type("audio/mpeg")?;
    Ok(PlaybackSource::url(alternative).with_loading_policy(PlaybackLoadingPolicy::OnPlay))
}
```

Use `PlaybackSource::url_alternatives` when an application can offer multiple
alternatives:

```rust
use dioxus_audio::AudioError;
use dioxus_audio::playback::{PlaybackSource, PlaybackSourceAlternative};

fn episode_with_fallbacks() -> Result<PlaybackSource, AudioError> {
    PlaybackSource::url_alternatives([
        PlaybackSourceAlternative::new("/media/episode.webm")?
            .with_media_type("audio/webm; codecs=opus")?,
        PlaybackSourceAlternative::new("/media/episode.mp3")?
            .with_media_type("audio/mpeg")?,
        PlaybackSourceAlternative::new("/media/episode")?,
    ])
}
```

Playback skips only media-type hints the browser reports as definitely
unsupported. Untyped, `maybe`, and `probably` alternatives receive real load
attempts in order. Metadata remains tentative; `canplay` selects and exposes the
playable alternative. Initial failures continue to the next alternative, while a
failure after selection is terminal and never switches media implicitly.
If no alternative becomes playable, `PlaybackSnapshot::alternative_failures`
reports each attempted or skipped alternative in order with an `unsupported`,
`network`, `decode`, `graph-ineligible`, or `unknown` failure kind.

`Eager` (the default) starts loading when the source becomes current. `OnPlay`
keeps the source `Dormant` without an attached media resource until `play()` is
requested. Pausing while an on-play source is still loading clears play intent
without cancelling acquisition. URL ownership remains with the application:
replacement, unload, and owner cleanup detach the media resource but never
revoke an application-supplied URL, including an application-owned `blob:` URL.

## Track loading and playback

For custom controls, `use_audio_player` exposes a `PlaybackSnapshot` through
`controller.snapshot()`. Read the fields independently:

- **Source:** check the lifecycle, `selected_alternative`, and `source_failure`
  to distinguish selection from terminal failure.
- **Transport:** a play request remains `PlayPending` until the browser
  confirms `Playing`. If the browser requires a user gesture, retry from a
  button press. This recoverable failure clears on retry, confirmed play,
  source replacement, unload, or terminal source failure.
- **Readiness and network:** `network` reports inactive, unknown, loading,
  idle, or stalled activity. Transport can still say `Playing` while the
  player waits for data on a stalled connection.

`PlaybackSnapshot::buffered` and `seekable` are immutable, sorted source-time
range snapshots for the current source attempt. Overlapping or touching ranges
are merged, but later snapshots may be empty or smaller. Treat both collections
as UI guidance: buffered time is not byte-transfer progress, and a seekable
observation does not guarantee that the same seek will remain available later.
Replacement, fallback, unload, and terminal failure clear the observations, and
late events from an older source attempt cannot republish them.

Calling `controller.stop()` atomically pauses playback, resets position to zero,
invalidates an outstanding play request, and returns a loaded source to
`Ready`/`Idle`. Whole-source repeat is available through `repeat()`,
`set_repeat()`, and `toggle_repeat()`; it remains enabled or disabled when the
source is replaced or unloaded and applies to the next loaded source. It is
separate from looping a selection.

## Play a selection

Use `play_bounded_once()` or `play_bounded_loop()` to play one controlled
`WaveformSelection` once or repeatedly:

```rust
use dioxus_audio::analysis::WaveformSelection;
use dioxus_audio::playback::{AudioPlayerController, PlaybackCommandError};

fn play_excerpt(
    controller: AudioPlayerController,
    repeat: bool,
) -> Result<(), PlaybackCommandError> {
    let selection = WaveformSelection::new(12.5, 18.0);
    if repeat {
        controller.play_bounded_loop(selection)
    } else {
        controller.play_bounded_once(selection)
    }
}
```

The command requires a playable source, a positive authoritative duration
reported by the browser, and a non-collapsed selection wholly inside that
duration. The `initial_duration` hook argument is presentation fallback and does
not make a duration authoritative. A valid run pauses, seeks to the selection
start, waits for the correlated `seeked` outcome, requests play, and waits for
browser confirmation before `PlaybackSnapshot::bounded` becomes `Active`.

Ordinary `pause()` preserves the bounded range and `play()` resumes it. A
committed [interactive waveform edit](waveform-data.md#edit-a-selection)
automatically retargets an active run. `retarget_bounded_playback()` does the same for
other controlled selection UIs: it keeps the current media position when that
position remains in the replacement range, or pause-seeks to the new start and
waits for the correlated seek before optionally resuming.

An ordinary `seek()` or `skip()` cancels boundary enforcement without changing
the application-owned selection. `cancel_bounded_playback()` explicitly
cancels the bound, while a new bounded run, another retarget, source replacement,
unload, stop, and owner cleanup invalidate superseded seek, play, pause, and
deadline outcomes. Native whole-source looping stays disabled while the player
enforces a selection, regardless of the retained `repeat()` preference.

- `Completed`: one-shot playback pauses at the end and clamps the reported
  position to the exact selection end.
- `Wrapping`: a loop pauses, seeks to the start, waits for that seek, and
  requests play again.
- `Failed`: a seek timeout or activation rejection stops the bounded run.
  The source remains available for ordinary playback.

### Timing limits

Media observations and a playback-rate-adjusted deadline both enforce the
boundary. Rate changes re-arm that deadline, and visibility restoration samples
actual media time. If a hidden or throttled loop is observed late, playback
restarts once from the range start; it does not synthesize missed iterations or
preserve modulo phase.

Pause-seek-play ordering, lifecycle publication, completion clamping, and stale
outcome rejection are controller guarantees. The browser schedules audible
boundaries. Bounded playback is not sample-accurate, loop wraps are not
gapless, and there is no guaranteed maximum overshoot.

## Set mute and output level

Mute is observable through `muted()` and can be changed with `set_muted()` or
`toggle_muted()` without pausing playback, seeking, or changing the retained
audibility level. `set_audibility_level()` accepts a finite normalized value in
the inclusive range `0.0..=1.0`; invalid values are rejected without changing
public state. Mute and level preferences survive source replacement and unload
and apply to the next source.

Always inspect `audibility_capability()` before describing the level as
effective output gain. Direct playback reports
`PlaybackAudibilityCapability::BestEffortMediaElement`: the browser media
element receives the value, but some platforms, notably iOS, may not apply it
to perceived loudness. `EffectiveGraphGain` is reserved for graph-backed
playback; direct control does not claim that guarantee. Mute and all transport
commands remain independent from level capability.

## Enable graph gain and live analysis

For [live analysis](live-analysis.md) before the gain stage and effective
output gain, opt into Web Audio when creating the player:

```rust
use std::time::Duration;

use dioxus::prelude::*;
use dioxus_audio::components::{LevelMeter, PlaybackPlayPauseButton};
use dioxus_audio::playback::{
    PlaybackOptions, PlaybackSource, use_audio_player_with_options,
};

#[component]
fn GraphPlayer(source: ReadSignal<Option<PlaybackSource>>) -> Element {
    let player = use_audio_player_with_options(
        source,
        Duration::ZERO,
        PlaybackOptions::graph_backed(),
    );
    rsx! {
        PlaybackPlayPauseButton { controller: player }
        LevelMeter { analyser: player.analyser() }
    }
}
```

Direct playback is the default. You cannot switch modes reactively. The first
eligible source creates the graph. Its context, pre-gain analyser, and gain
node survive unload and replacement with eligible `AudioData` or URLs.
Graph state is independent of source and transport: awaiting source,
preparing, suspended, running, interaction required, or terminal unavailability.

URL-addressable alternatives are direct-only unless they explicitly request
anonymous CORS:

```rust
use dioxus_audio::AudioError;
use dioxus_audio::playback::{
    PlaybackSource, PlaybackSourceAlternative, PlaybackSourceCrossOrigin,
};

fn graph_source(url: &str) -> Result<PlaybackSource, AudioError> {
    let alternative = PlaybackSourceAlternative::new(url)?
        .with_media_type("audio/mpeg")?
        .with_cross_origin(PlaybackSourceCrossOrigin::Anonymous);
    assert!(alternative.is_graph_eligible());
    Ok(PlaybackSource::url(alternative))
}
```

Playback applies the declared `crossOrigin` policy before graph attachment and
before assigning `src`. The server must authorize the anonymous cross-origin
request. Rejection is an initial source-attempt failure and may fall back to the
next eligible alternative. Alternatives without a cross-origin policy and those
using `UseCredentials` remain available to ordinary direct playback, but a
graph-backed owner skips them as `GraphIneligible` without speculative graph
attachment.

A graph-backed play request invokes context resume and media play in the same
activation turn and reports `Playing` only after both succeed. Rejection or a
later context suspension pauses the media and reports an interaction-required
failure that can be retried. Analysis observes the source before mute
and level gain, so visualizations remain meaningful at zero output gain. A
terminal setup failure invalidates analysis, permanently changes that owner's
level capability to `BestEffortMediaElement`, and continues with direct
transport. A later failure of an already selected URL-addressable alternative is
terminal and does not silently choose another alternative.

## Arrange and localize controls

The same controller can drive independently arranged `PlaybackSeekSlider`,
`PlaybackSkipButton`, `PlaybackStopButton`, `PlaybackPlayPauseButton`,
`PlaybackRateButton`, `PlaybackMuteButton`, `PlaybackAudibilitySlider`, and
`PlaybackRepeatButton` components. Labels, signed skip amounts, and the rate
cycle are configurable. Mute and repeat use stable labels and native pressed
state. The seek and audibility sliders expose meaningful value text, which can
be replaced with localized `value_text`. `PlaybackStatusAnnouncer` is an optional
polite live region for coarse lifecycle, waiting, stalled, and recovery changes.
During bounded playback it restricts messages to discrete start, completion,
cancellation, useful wrapping, and failure transitions. It never announces
position, range snapshots, selection drafts, or audibility changes. Bounded
messages can be localized independently with
`BoundedPlaybackAnnouncementLabels`.

See the [playback examples](../demo/src/examples/playback.rs) for complete
players, URL fallback, and graph-backed controls.
