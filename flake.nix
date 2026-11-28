{
  description = "Mangosteen development toolchain";

  inputs.nixpkgs.url = "github:nixos/nixpkgs/nixpkgs-unstable";

  outputs = { nixpkgs, ... }:
    let
      pnpmVersion = nixpkgs.lib.removePrefix "pnpm@"
        (builtins.fromJSON (builtins.readFile ./package.json)).packageManager;

      # The locked nixpkgs has pnpm 12.9.0. Fetch the native binary for the
      # exact release declared in package.json instead.
      pnpmPlatforms = {
        x86_64-linux = {
          package = "linux-x64";
          hash = "sha256-iuta0rfnH8P4H1cvsxB0SfwO+Km+TkzfUdnUmSkhu1E=";
        };
        aarch64-linux = {
          package = "linux-arm64";
          hash = "sha256-mGgH47qvYxC3cPO9RW6/bclfRp1CxhDA30qaPX+E1Jg=";
        };
        aarch64-darwin = {
          package = "darwin-arm64";
          hash = "sha256-y4SnwcBYtd4FDXB3Bnb5I/mKxXJqtKBhHybmFogZtaA=";
        };
      };
    in
    {
      devShells = nixpkgs.lib.genAttrs (builtins.attrNames pnpmPlatforms) (system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
          node = pkgs.nodejs_26;
          platform = pnpmPlatforms.${system};
          isLinux = pkgs.stdenv.hostPlatform.isLinux;
          pnpm = pkgs.stdenvNoCC.mkDerivation {
            pname = "pnpm";
            version = pnpmVersion;
            src = pkgs.fetchurl {
              url = "https://registry.npmjs.org/@pnpm/exe.${platform.package}/-/exe.${platform.package}-${pnpmVersion}.tgz";
              hash = platform.hash;
            };
            nativeBuildInputs = pkgs.lib.optionals isLinux [ pkgs.autoPatchelfHook ];
            buildInputs = pkgs.lib.optionals isLinux [ pkgs.stdenv.cc.cc.lib ];
            installPhase = ''
              mkdir -p $out/bin
              install -m755 pnpm $out/bin/pnpm
            '';
          };
        in
        {
          default = pkgs.mkShell {
            packages = [ node pnpm pkgs.git ];
          };
        });
    };
}
