# Recording

## Choose a microphone

Use HTTPS, `localhost`, or `127.0.0.1` and allow microphone access. In the
[quick-start app](../README.md#quick-start), mount `AudioStyles` once and
pass the same recorder to the status indicator, waveform, and controls:

```rust
use dioxus::prelude::*;
use dioxus_audio::components::{
    AudioInputSelector, LiveWaveform, MicrophoneStatusIndicator,
    RecorderClearButton, RecorderControls,
};
use dioxus_audio::devices::use_audio_input_devices;
use dioxus_audio::recorder::{RecorderOptions, use_audio_recorder};

#[component]
fn Recorder() -> Element {
    let devices = use_audio_input_devices();
    let recorder = use_audio_recorder(RecorderOptions::default(), devices.selected().into());

    rsx! {
        AudioInputSelector { devices }
        MicrophoneStatusIndicator { status: recorder.microphone() }
        LiveWaveform { analyser: recorder.analyser() }
        RecorderControls { recorder }
        RecorderClearButton { recorder }
    }
}
```

`use_audio_input_devices` enumerates inputs and refreshes the list on device
changes. Use `devices.request_permission()` to ask for access before recording.
If the selected device disappears, selection returns to `None` (the browser
default). `recorder.start()` snapshots the selection. Changing
`devices.selected()` does not switch an active recording.

## Keep the finished recording

Read `recorder.completed()` to react to a finished `RecordedAudio`, then call
`recorder.clear_completed()` only after consuming it successfully. Keeping the
value until persistence succeeds lets an application retry without losing the
captured bytes. Consumers that maintain their own retry queue can use
`recorder.take_completed()` to move the recording out without cloning its
audio buffer. The start button stays disabled while the recorder holds a
completed clip. Use `RecordedAudio::audio` for [playback](playback.md) or
[decoding](decoded-audio.md), and `peaks` for a [preview](waveform-data.md).

For custom layouts, pass the same recorder to `RecorderStartButton`,
`RecorderCancelButton`, `RecorderPauseResumeButton`, `RecorderStopButton`, and
`RecorderClearButton`. Each native button exposes command validity through its
disabled state and accepts application-specific labels. Mount
`RecorderStatusAnnouncer` when the application needs polite, coarse lifecycle
announcements; it does not announce `recorder.elapsed()` or
[live analysis](live-analysis.md) updates.

## Supply an existing media stream

If your browser app already owns a `web_sys::MediaStream`, wrap it in an
opaque `RecordingSource` to avoid another device request. This helper needs
`web-sys` 0.3 with the `MediaStream` feature on `wasm32-unknown-unknown`.

```rust
use dioxus_audio::recorder::{
    AudioRecorder, RecorderCommandError, RecordingSource, RecordingSourceShutdown,
};

fn record_stream(
    recorder: AudioRecorder,
    stream: &web_sys::MediaStream,
    disposable: bool,
) -> Result<(), RecorderCommandError> {
    let mut source = RecordingSource::from_media_stream(stream);
    if disposable {
        source = source.with_shutdown(RecordingSourceShutdown::StopAudioTracks);
    }
    recorder.start_with_source(source)
}
```

Keep the raw stream if you need to use or stop it later; the controller does
not expose it. The stream must contain exactly one live audio track. The
recorder creates an audio-only view, ignoring video. A live track remains
valid when the browser mutes it or your app disables it.

- `PreserveTracks` (default) never calls `stop()` on the supplied track.
- `StopAudioTracks` authorizes the recorder to stop the accepted audio track
  exactly once on completion, discard, failure, source end, or unmount.
  Use this only if every consumer of the shared track can stop.

`recorder.source_availability()` reports `Live` or `Interrupted` independently
of the pause state while a source is active. Browser mute and unmute events
update availability without pausing elapsed time. The recorder neither polls
nor changes the track's application-controlled `enabled` state. If the track
ends during capture or pause, the recorder finalizes valid partial audio;
`RecordingOutcome::Completed` identifies `SourceEnded` separately from
`Requested` and `UnexpectedEnd` completion.

Both paths enter `Preparing` and share encoder selection, chunk delivery,
elapsed time, pause and resume, analysis, and completion behavior. Only
`recorder.start()` requests microphone access and applies capture constraints.
With a supplied stream, `requested_constraints()`, `settings()`, and the
completed recording's input identity remain unknown.

## Check constraints and encoder support

`RecorderOptions::constraints` accepts portable `Ideal` or `Exact` requests for
channel count, sample rate, echo cancellation, noise suppression, and latency.
The recorder snapshots constraints when it accepts `start()`. Later changes
apply to the next recording.

Use `recorder.requested_constraints()` for that snapshot,
`recorder.constraint_capabilities()` for the constraint fields the browser
recognizes, and `recorder.settings()` for the effective settings reported by
the acquired source. Effective fields are optional because browsers
do not report all settings consistently. An exact-constraint failure has
`AudioErrorKind::Overconstrained`; `overconstrained_constraint()` identifies the
rejected browser constraint when supplied by the browser.

`recorder.media_type()` exposes the selected encoder format once recording
starts. `is_recorder_mime_type_supported()` can be used before starting to probe
a candidate format, but a positive probe only means the browser recognizes the
type. It does not guarantee source acquisition, recorder construction, or a
successful recording.

## Receive ordered chunks

Chunk delivery is opt-in and supplements the final `RecordedAudio`. Give
this hook a queue owned by the calling component so your upload or persistence
task can drain it:

```rust
use std::time::Duration;

use dioxus::prelude::*;
use dioxus_audio::RecordingChunk;
use dioxus_audio::devices::AudioInputDevices;
use dioxus_audio::recorder::{
    AudioRecorder, RecorderOptions, RecordingChunkDelivery, use_audio_recorder,
};

fn use_chunk_recorder(
    devices: AudioInputDevices,
    mut pending_chunks: Signal<Vec<RecordingChunk>>,
) -> AudioRecorder {
    let mut options = RecorderOptions::default();
    options.chunk_delivery = Some(RecordingChunkDelivery::new(
        Duration::from_millis(250),
        move |chunk: RecordingChunk| {
            pending_chunks.write().push(chunk);
        },
    ));
    use_audio_recorder(options, devices.selected().into())
}
```

In the recorder component, create the queue with
`let pending_chunks = use_signal(Vec::new);` and call
`use_chunk_recorder(devices, pending_chunks)` instead of `use_audio_recorder`.

The accepted `start()` snapshots the delivery configuration and selected encoder
preferences. Cadence is approximate: browsers choose actual fragment boundaries
and may produce no data at a boundary. Every delivered chunk owns non-empty
encoded bytes and carries the effective media type, a recorder-local
`RecordingId`, and a zero-based contiguous sequence. Chunks are delivered
serially in browser event order and are not guaranteed to be independently
playable.

While an opted-in recording is active or paused,
`recorder.request_chunk_boundary()` asks the browser for another best-effort
boundary. The request does not promise exact timing, a non-empty chunk, or a
fragment that can be played without earlier chunks.

Your callback takes ownership of the chunk. The library provides no upload,
persistence, retry, acknowledgement, or backpressure queue. The recorder
still retains every browser fragment needed for final `RecordedAudio`, so chunk
delivery does not reduce completion memory. On success, all final chunks are
delivered before `recorder.completed()` becomes populated. Discard and unmount
suppress output that has not already been handed off.

### Handle failures

If incremental blob conversion fails, `recorder.chunk_delivery_failure()`
identifies the recording and failed sequence. Chunk delivery ends for that
recording, but capture continues. The recorder still tries to assemble the
final `RecordedAudio` from independently retained browser fragments. A recorder,
encoder, or final-assembly failure instead ends the recording, suppresses future
chunks and completed output, and appears in `recorder.outcome()`.

`RecordedAudio::recording_id` correlates completion with its chunks.
`recorder.outcome()` exposes the same ID for completed, discarded, and failed
recordings. Configuration rejected before `start()` is accepted has no outcome.

See the [complete recorder example](../demo/src/examples/recorder.rs) for
device selection, stream ownership, and chunk handling in one component.
