# Styling audio components

[Load `AudioStyles` once](../README.md#styles), then choose where your
application sets CSS custom properties. Each property inherits independently:
the nearest explicit `--dioxus-audio-*` value wins, followed by the matching
daisyUI theme variable and finally the standalone default.

## Choose the scope

- **One theme for the app:** set properties on a shared ancestor. See the
  [studio stylesheet](../demo/src/examples/styles/studio.css).
- **Different themes on the same page:** wrap each group and set only the
  properties that change. Compare the [wrappers](../demo/src/examples/styles/scoped.rs)
  with their [scoped styles](../demo/src/examples/styles/scoped.css).
- **Existing daisyUI theme:** leave the package properties unset to follow
  the surrounding theme, as in the [daisyUI example](../demo/src/examples/styles/daisy.rs).

## Check the result

Use the [hosted style guide](https://audio-demo.dioxus.cc/styles) for working
recipes and the complete list of stable properties. Internal `--_dxa-*`
variables, classes, DOM structure, state selectors, and accessibility
attributes are implementation details. Use your own wrappers for layout.

Check text contrast, visible keyboard focus, and interaction states in each
theme. Make sure recording, error, warning, and success states remain distinct.
