set lazy
set default-list
set ignore-comments

# The demo app: `just demo <recipe>`, or `just <recipe>` in demo/.
mod demo

# Run the CI jobs.
ci: fmt clippy test doc audit deny demo::test

# Check formatting.
fmt:
    cargo fmt --all --check

# Run clippy.
clippy:
    cargo clippy --workspace --all-targets --all-features --locked -- --deny warnings

# Run the native test suite.
test:
    cargo test --workspace --all-features --locked

# Build the documentation.
[env("RUSTDOCFLAGS", "--deny warnings")]
doc:
    cargo doc --workspace --all-features --no-deps --locked
    cargo doc --workspace --all-features --no-deps --locked --target wasm32-unknown-unknown

# Audit both Cargo lockfiles for vulnerable crates.
audit:
    cargo audit
    cargo audit --file demo/Cargo.lock --no-fetch

# Check dependency advisories, bans, licenses and sources.
deny:
    cargo deny --workspace --all-features --locked check
