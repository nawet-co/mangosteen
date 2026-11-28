# Mangosteen

An Effect platform for a typing practice app.

## Develop

The flake pins Node 26.13.1 and pnpm 12.23.0. Enter the development shell and install dependencies.

```sh
nix develop
pnpm install --frozen-lockfile
pnpm dev
```

Alchemy runs the API in its local Cloudflare runtime and starts Vite for the frontend. Open the web URL it prints and use **Check connection** to call the shared health endpoint. The API exposes `GET /api/health`. Local development uses simulated resources.

For frontend development against an existing API, run `pnpm dev:web` and set `VITE_API_URL` to that API's origin. Its fallback is `http://localhost:3000`.

## Workspace

- `apps/web` contains the Effect UI browser app and Vite+ configuration.
- `apps/server` contains the Effect HttpApi handlers and Alchemy Worker entrypoint.
- `packages/api` defines the shared schemas and API contract.
- `infra` composes the Alchemy stack, including Cloudflare state and the web and API Workers.

The Effect UI dependency is a commit snapshot. Effect and Alchemy versions are pinned in the pnpm workspace catalog. The frontend currently checks API connectivity.

## Checks

```sh
pnpm typecheck
pnpm check
pnpm build
```

Use `pnpm fix` to apply Ultracite's Oxlint and Oxfmt fixes.

## Cloudflare deployment

Configure Alchemy's Cloudflare profile once, then deploy to an explicit stage.

```sh
pnpm --filter @mangosteen/infra exec alchemy profile edit --add Cloudflare
pnpm deploy --stage prod
```

Deployment uses Cloudflare state and returns web and API URLs. Local development uses state under `infra/.alchemy/` and runs without Cloudflare credentials. Alchemy supplies the public API URL to the frontend build. The initial read-only health API allows cross-origin GET requests. Restrict CORS when adding authenticated endpoints. Keep secrets in runtime bindings.

Nix is required to validate and enter the flake shell. JavaScript checks can also run under a compatible existing Node runtime.

## Why the flake exists

`flake.nix` defines the development tools; `flake.lock` pins the exact nixpkgs revision that supplies them. Together they give local development and CI the same Node and pnpm versions without changing your system installation. `pnpm-lock.yaml` separately pins the JavaScript dependencies. Nix is a development tool here; the deployed API runs in Cloudflare's Worker runtime.

The shell selects `nodejs_26`; the locked nixpkgs revision fixes its exact version. It reads the pnpm version from `package.json` and fetches that release with a separate checksum for Linux x64, Linux ARM64, and Apple Silicon, because the locked nixpkgs supplies an older pnpm release. The `.envrc` can load the shell automatically when using direnv.

To upgrade Node, run `nix flake update nixpkgs`, check the new `nodejs_26` version (or choose a newer major), and update the `package.json` engine requirement, Node types, and this documentation as needed. For pnpm upgrades, update `packageManager` and the flake's binary checksums. Regenerate the pnpm lockfile when dependency pins change, then verify:

```sh
nix flake check --all-systems --no-build
nix develop --command pnpm install --frozen-lockfile
nix develop --command pnpm typecheck
nix develop --command pnpm check
nix develop --command pnpm build
```
