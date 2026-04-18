{
  description = "Activepieces development environment";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = import nixpkgs { inherit system; };
        isLinux = pkgs.stdenv.hostPlatform.isLinux;
      in
      {
        devShells.default = pkgs.mkShell {
          buildInputs = with pkgs; [
            # JS runtime & package manager
            nodejs_22
            pnpm
            turbo

            # Native compilation (bcrypt, sqlite3, isolated-vm)
            python3
            gcc
            gnumake
            pkg-config

            # PDF processing
            poppler-utils

            # General utilities
            git
            curl
            unzip
            openssh

            # Dev services
            postgresql_16
            redis
          ] ++ pkgs.lib.optionals isLinux [
            # Linux-only: isolated-vm sandboxing
            libcap
          ];

          shellHook = ''
            echo "Activepieces dev environment"
            echo "Node: $(node --version)"
            echo "pnpm: $(pnpm --version)"
            export LANG=en_US.UTF-8
            export LC_ALL=en_US.UTF-8
          '';
        };
      }
    );
}
