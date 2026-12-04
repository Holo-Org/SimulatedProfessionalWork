{
  description = "EpiTrello's toolchain, and later its packages, checks and NixOS module";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    jj-vet = {
      url = "github:renman-ymd/jj-vet";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs =
    { nixpkgs, jj-vet, ... }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "aarch64-darwin"
      ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system} system);
    in
    {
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
              pkgs.nushell
            ];
          };
        }
      );
    };
}
