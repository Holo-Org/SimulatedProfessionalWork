{
  # EpiTrello's `ci` devShell on the nixpkgs its flake.lock pins, plus nixpkgs' Playwright
  # browsers. Each shell differs only in which browsers PLAYWRIGHT_BROWSERS_PATH holds.
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/478c8314389ef60a6286b825d8ab363ab62f73bd";

  outputs =
    { nixpkgs, ... }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-darwin"
      ];
      forAll = f: nixpkgs.lib.genAttrs systems (s: f nixpkgs.legacyPackages.${s});
      shell =
        pkgs: browsers:
        pkgs.mkShellNoCC {
          packages = [
            pkgs.bun
            pkgs.nodejs-slim
            pkgs.biome
            pkgs.lychee
          ];
          env = {
            PLAYWRIGHT_BROWSERS_PATH = "${browsers}";
            PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD = "1";
            # Playwright validates a browser's libraries on Linux only, and writes a marker
            # into the browser's directory, which is read-only in the store.
            PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = "true";
          };
        };
      only = pkgs: overrides:
        pkgs.playwright-driver.browsers.override (
          {
            withChromium = false;
            withChromiumHeadlessShell = false;
            withFirefox = false;
            withWebkit = false;
            withFfmpeg = false;
          }
          // overrides
        );
    in
    {
      devShells = forAll (pkgs: {
        # Chromium's headless shell alone: what a headless run launches.
        default = shell pkgs (only pkgs { withChromiumHeadlessShell = true; });
        # Chromium and its headless shell.
        chromium-both = shell pkgs (only pkgs {
          withChromium = true;
          withChromiumHeadlessShell = true;
        });
        # nixpkgs' own `browsers-chromium`, which leaves the headless shell out.
        browsers-chromium = shell pkgs pkgs.playwright-driver.browsers-chromium;
      });
    };
}
