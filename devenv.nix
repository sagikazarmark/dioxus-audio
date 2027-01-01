{ config, pkgs, ... }:

let
  cwd = "${config.git.root}/demo";
  port = toString config.processes."demo:serve".ports.http.value;
in
{
  cachix.pull = [ "sagikazarmark-ci" ];
  dotenv.enable = true;

  env = {
    # Required by arborium
    CC_wasm32_unknown_unknown = "${pkgs.llvmPackages.clang-unwrapped}/bin/clang";

    PLAYWRIGHT_BASE_URL = "http://127.0.0.1:${port}";

    CF_SEND_TELEMETRY = "false";
    WRANGLER_SEND_METRICS = "false";
    WEBKIT_EGL_VENDOR = if pkgs.stdenv.isLinux then
      "${pkgs.mesa}/share/glvnd/egl_vendor.d/50_mesa.json" else "";
  };

  packages = with pkgs; [
    just
    actionlint
    caddy
    jq

    cargo-audit
    cargo-deny
    cargo-release
    cargo-watch
  ];

  browsers = {
    lightpanda = {
      enable = true;
      serve.enable = true;
      serve.protocols = [ "cdp" ];
    };

    playwright = {
      enable = true;
      packageLock = ./demo/package-lock.json;
      browsers = [
        "chromium"
        "chromium-headless-shell"
        "firefox"
        "webkit"
        "ffmpeg"
      ];
    };
  };

  languages.rust = {
    enable = true;
    channel = "stable";
    targets = [ "wasm32-unknown-unknown" ];

    lld.enable = true;
  };

  languages.javascript = {
    enable = true;
    npm.enable = true;
  };

  dioxus = {
    enable = true;
    cargoLock = ./demo/Cargo.lock;
  };

  tasks."demo:assets" = {
    inherit cwd;
    description = "Build the demo's stylesheet";
    exec = "just build-assets";
  };

  processes = {
    "demo:assets" = {
      inherit cwd;
      after = [ "demo:assets" ];
      exec = "just watch-assets";
    };

    "demo:serve" = {
      inherit cwd;
      after = [ "devenv:processes:demo:assets@started" ];
      ports.http.allocate = 8080;
      exec = "just serve --port ${port}";
    };
  };

  outputs.demo = import ./demo/default.nix { inherit config pkgs; };
}
