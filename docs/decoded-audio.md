# Decoded audio

Use `decode_audio_data` in a browser to inspect a complete `AudioData` value,
such as the `audio` field of a [finished recording](recording.md#keep-the-finished-recording).
The operation consumes the encoded audio and copies the decoded samples into
one immutable Rust allocation, with each channel in its own contiguous slice:

```rust
use dioxus_audio::AudioData;
use dioxus_audio::decoding::{DecodeOptions, decode_audio_data};

async fn inspect(audio: AudioData) -> Result<(), Box<dyn std::error::Error>> {
    let decoded = decode_audio_data(audio, DecodeOptions::default()).await?;

    println!(
        "{} channels, {} frames at {} Hz ({:?})",
        decoded.channel_count(),
        decoded.frame_count(),
        decoded.sample_rate(),
        decoded.duration(),
    );
    for channel in decoded.channels() {
        let peak = channel.iter().fold(0.0_f32, |max, sample| max.max(sample.abs()));
        println!("Channel peak: {peak}");
    }

    Ok(())
}
```

## Interpret the result

The reported sample rate is the browser decode context's effective rate, not a
claim about the encoded source's original rate. The media type is retained as
part of `AudioData` but browser `decodeAudioData` does not consume it; media-type
support probes therefore cannot prove that a particular payload will decode.
Unsupported codecs, malformed or truncated input, and decoder refusal all map
to the portable `DecodeErrorKind::DecodeRejected` outcome.

## Limit memory use

`DecodeOptions` defaults to a 128 MiB ceiling for the Rust-owned planar `f32`
copy and allows an explicit `with_max_decoded_bytes` override. The size uses
checked channel, frame, and sample-width arithmetic, and a resource-limit error
reports both required and configured bytes. This gate runs only after the
browser has decoded the complete file, so it cannot prevent the browser's first
allocation of pulse-code modulation (PCM) samples. A successful copy can
briefly retain two PCM representations, excluding the encoded data and the
decoder's own storage.

## Release resources

Each operation owns an internal `AudioContext` and requests context cleanup when
it settles or its future is dropped. Dropping the future suppresses result
publication, but does not promise to abort decoding work already started by the
browser.

`DecodedAudio` provides no streaming, mutation, resampling, or transformed
output. Keep the original encoded audio for [playback](playback.md).
See the [decoding example](../demo/src/examples/decoding.rs) for handling
limits and rejected input.
