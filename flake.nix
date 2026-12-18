{
  description = "EpiTrello's toolchain, packages and checks, and later its NixOS module";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    jj-vet = {
      url = "github:renman-ymd/jj-vet";
      inputs.nixpkgs.follows = "nixpkgs";
    };
    # nix-community/bun2nix#110, which reads the lockfile Bun 1.4 writes. Back to
    # nix-community/bun2nix once a release includes it.
    bun2nix = {
      url = "github:Mic92/bun2nix/0456acb1b7394fc14c414b056aa889df5124943a";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs =
    {
      self,
      nixpkgs,
      jj-vet,
      bun2nix,
      ...
    }:
    let
      inherit (nixpkgs) lib;
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "aarch64-darwin"
      ];
      forAllSystems = f: lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system} system);

      epitrello = lib.fileset.toSource {
        root = ./epitrello;
        fileset = lib.fileset.unions [
          ./epitrello/package.json
          ./epitrello/bun.lock
          ./epitrello/tsconfig.base.json
          ./epitrello/web
          ./epitrello/server
        ];
      };
    in
    {
      packages = forAllSystems (
        pkgs: system:
        let
          bun = bun2nix.packages.${system}.default;
          bunDeps = bun.fetchBunDeps { bunNix = ./epitrello/bun.nix; };
        in
        {
          node-modules = pkgs.stdenv.mkDerivation {
            pname = "epitrello-node-modules";
            version = "0.0.0";
            src = epitrello;
            inherit bunDeps;
            nativeBuildInputs = [ bun.hook ];
            dontUseBunBuild = true;
            dontUseBunCheck = true;
            dontFixup = true;
            installPhase = ''
              runHook preInstall
              mkdir -p $out/web $out/server
              cp -a node_modules $out/
              cp -a web/node_modules $out/web/
              cp -a server/node_modules $out/server/
              runHook postInstall
            '';
          };

          web = pkgs.stdenv.mkDerivation {
            pname = "epitrello-web";
            version = "0.0.0";
            src = epitrello;
            inherit bunDeps;
            nativeBuildInputs = [
              bun.hook
              pkgs.nodejs-slim
            ];
            dontUseBunBuild = true;
            dontUseBunCheck = true;
            buildPhase = ''
              runHook preBuild
              (cd web && node node_modules/vite/bin/vite.js build)
              runHook postBuild
            '';
            installPhase = ''
              runHook preInstall
              cp -r web/dist/client $out
              runHook postInstall
            '';
          };

          coverage = pkgs.stdenv.mkDerivation {
            pname = "epitrello-coverage";
            version = "0.0.0";
            src = epitrello;
            nativeBuildInputs = [
              pkgs.bun
              pkgs.nodejs-slim
            ];
            buildPhase = ''
              runHook preBuild
              cp -a ${self.packages.${system}.node-modules}/. .
              chmod -R u+w .
              (cd web && node node_modules/vitest/vitest.mjs run --coverage)
              (cd server && bun test --coverage --coverage-reporter=text --coverage-reporter=lcov)
              runHook postBuild
            '';
            # Each runner names files from its own package; Codecov needs them from the
            # repository's root.
            installPhase = ''
              runHook preInstall
              mkdir $out
              sed 's|^SF:|SF:epitrello/web/|' web/coverage/lcov.info > $out/web.lcov
              sed 's|^SF:|SF:epitrello/server/|' server/coverage/lcov.info > $out/server.lcov
              runHook postInstall
            '';
          };

          server = bun.mkDerivation {
            pname = "epitrello-server";
            version = "0.0.0";
            src = epitrello;
            inherit bunDeps;
            module = "server/src/index.ts";
          };
        }
      );

      checks = forAllSystems (
        pkgs: system:
        {
          bun-nix = pkgs.runCommand "bun-nix-matches-bun-lock" {
            nativeBuildInputs = [ bun2nix.packages.${system}.default ];
          } ''
            bun2nix --lock-file ${./epitrello/bun.lock} --output-file bun.nix
            diff -u ${./epitrello/bun.nix} bun.nix
            touch $out
          '';
        }
        // jj-vet.lib.checks {
          inherit pkgs;
          src = jj-vet.lib.source ./.;
          toolchain = self.devShells.${system}.ci;
          setup = ''
            cp -a ${self.packages.${system}.node-modules}/. epitrello/
            chmod -R u+w epitrello
          '';
        }
      );

      devShells = forAllSystems (
        pkgs: system:
        let
          ci = pkgs.mkShellNoCC {
            packages = [
              pkgs.bun
              pkgs.nodejs-slim
              pkgs.biome
              pkgs.lychee
            ];
          };
        in
        {
          inherit ci;
          default = pkgs.mkShellNoCC {
            inputsFrom = [ ci ];
            packages = [
              jj-vet.packages.${system}.default
              bun2nix.packages.${system}.default
              pkgs.nushell
            ];
          };
        }
      );
    };
}
