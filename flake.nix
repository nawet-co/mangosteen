{
  description = "Mangosteen development toolchain";

  inputs.nixpkgs.url = "github:nixos/nixpkgs/nixpkgs-unstable";

  outputs = { nixpkgs, ... }:
    let
      pnpmVersion = nixpkgs.lib.removePrefix "pnpm@"
        (builtins.fromJSON (builtins.readFile ./package.json)).packageManager;

      pnpmPlatforms = {
        x86_64-linux = {
          package = "linux-x64";
          hash = "sha256-VYE7BPeO2Lr3q1cs+Zirdwc5mhpkz1OsyyMUVRCNBek=";
        };
        aarch64-linux = {
          package = "linux-arm64";
          hash = "sha256-o5LTQhsYX1xOsIsZpugNtr6UFS2lRhNvqQWBh477aUM=";
        };
        aarch64-darwin = {
          package = "darwin-arm64";
          hash = "sha256-xY1QF4qaeEOGkC0ZoM6HkoHzMr3Qdx8te9YELRP1K9k=";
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
