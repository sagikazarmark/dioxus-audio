{ config, pkgs }:

let
  common = {
    src = pkgs.lib.fileset.toSource {
      root = ../.;
      fileset = pkgs.lib.fileset.unions [
        ../Cargo.lock
        ../Cargo.toml
        ../README.md
        ../assets
        ./Cargo.lock
        ./Cargo.toml
        ./Dioxus.toml
        ./README.md
        ./package-lock.json
        ./package.json
        ./snippets
        ./index.html
        ./src
        ../src
      ];
    };
    env.CC_wasm32_unknown_unknown = "${pkgs.llvmPackages.clang-unwrapped}/bin/clang";
    cargoRoot = "demo";
  };
  modules = pkgs.importNpmLock.buildNodeModules {
    npmRoot = ./.;
    inherit (pkgs) nodejs;
    derivationArgs.npmFlags = [ "--ignore-scripts" ];
  };
  web = config.dioxus.import ./. (common // {
    buildAndTestSubdir = "demo";
    dxFlags = [ "--locked" "--debug-symbols" "false" ];
    preBuild = ''
      pushd demo
      ln -s ${modules}/node_modules node_modules
      node_modules/.bin/tailwindcss -i src/style.css -o build/style.css --minify
      popd
    '';
  });
in
web
