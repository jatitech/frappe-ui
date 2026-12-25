{
  description = "Development shell for frappe-ui";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs =
    { nixpkgs, ... }:
    let
      systems = [ "aarch64-darwin" "x86_64-linux" "aarch64-linux" ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
    in
    {
      devShells = forAllSystems (
        pkgs:
        let
          # Same major version as the release and docs workflows.
          nodejs = pkgs.nodejs_24;
        in
        {
          default = pkgs.mkShellNoCC {
            packages = [
              nodejs
              # Yarn runs package scripts with the Node it was built with, not the one on PATH.
              (pkgs.yarn.override { inherit nodejs; })
            ];
          };
        }
      );
    };
}
