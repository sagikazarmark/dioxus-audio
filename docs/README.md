# dioxus-audio guides

Start with the [quick start](../README.md#quick-start) to record a clip in
your browser. Try the [live demo](https://audio-demo.dioxus.cc/) or
[run the gallery locally](../demo/README.md#run-locally) to compare the controls.

| Task | Guide | Example source |
|---|---|---|
| Select an input and handle permission changes | [Microphones](recording.md#choose-a-microphone) | [Devices](../demo/src/examples/devices.rs) |
| Save a recording, capture a stream, or process chunks | [Recording](recording.md) | [Record and review](../demo/src/examples/recorder.rs) |
| Load a source, control transport, and enable graph gain | [Playback](playback.md) | [Players](../demo/src/examples/playback.rs) |
| Interpret an analyser snapshot | [Live analysis](live-analysis.md) | [Reactive readings](../demo/src/examples/live_analysis.rs) |
| Show input levels and frequency content | [Visualizers](live-analysis.md#display-live-values) | [Waveform, spectrum, and meter](../demo/src/examples/visualizers.rs) |
| Decode a file into immutable channel slices | [Decoded audio](decoded-audio.md) | [Decoding](../demo/src/examples/decoding.rs) |
| Reduce peaks or trim interleaved samples | [Analysis helpers](waveform-data.md#process-peaks-and-samples) | [Sample processing](../demo/src/examples/analysis.rs) |
| Zoom into a timeline or select a region to play | [Waveform data](waveform-data.md) | [Waveforms](../demo/src/examples/waveforms.rs) |
| Customize one control or the entire app | [Styles](styles.md) | [Theme recipes](../demo/src/examples/styles/) |

See [platform support](../README.md#platform-support) for browser requirements,
the [glossary](../CONTEXT.md) for domain terms, and the
[0.3.0 API reference](https://docs.rs/dioxus-audio/0.3.0/dioxus_audio/) for
types and signatures.
