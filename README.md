# Mangosteen

An Effect UI typing practice app.

## Develop

The flake supplies Node 26 and the pnpm version pinned in `package.json`. Enter the development shell and install dependencies. Nawet DS source and theme files live in the `ds` workspace package.

```sh
nix develop
pnpm install --frozen-lockfile
pnpm dev
```

Open `https://mangosteen.localhost` and start typing. The screen shows only the centered practice sentence, with the input focused automatically. Correct characters turn green, mistakes are red and underlined, and the cursor follows your input. Use Backspace to correct mistakes; click anywhere on the page to return focus. The app runs entirely in the browser; no API is required.

`pnpm dev` (or `pnpm dev:web`) starts Vite through Portless, which assigns the dev server a free port and provides local HTTPS; the first launch may request `sudo` to set up the proxy and trust its local certificate authority. To skip Portless, run `PORTLESS=0 pnpm dev`.

Open the Effect UI button in the bottom-right corner to inspect messages and state changes. Timer ticks are filtered from the timeline by default.

## Workspace

- `apps/web` contains the Effect UI browser app, Tailwind CSS, and Vite+ configuration.
- `packages/ds` contains the copied Nawet Effect UI source and theme.
- `infra` composes the Alchemy stack for the frontend deployment and Cloudflare state.

The Effect UI dependency is a commit snapshot. Effect and Alchemy versions are pinned in the pnpm workspace catalog. The frontend starts with one fixed practice sentence: “The quick brown fox jumps over the lazy dog.” Every character, including spaces and punctuation, is checked against the sentence. A small live WPM readout appears once typing starts. Timing uses the monotonic browser clock from the first committed character until the input reaches the sentence length, even when it contains errors. The final result then stays fixed. Raw WPM counts all characters currently entered (including mistakes), divided by five and by elapsed minutes; Backspace removes characters from that count without resetting the timer. Time away from the input is included. The icon-only restart button below the sentence clears the input and speed, resets the timer, and returns focus to typing. The adjacent cursor toggle switches between a line and a character-wide block cursor, returns focus to typing, and keeps its selection when restarting. The buttons use Tabler refresh and cursor-text icons ([MIT license](apps/web/public/tabler-icons-LICENSE.txt)).

## Checks

The frontend uses Tailwind's Vite plugin. The practice controls use Nawet's Effect UI Button and shared theme tokens. `apps/web/src/styles/index.css` keeps Mangosteen's green palette as dark-mode overrides and defines practice-specific colors and cursor rules. Shared typing text utilities keep the displayed sentence aligned with the invisible input. Keep conditional utility names as complete strings so Tailwind can detect them.

```sh
pnpm typecheck
pnpm check
pnpm build
```

Use `pnpm fix` to apply Ultracite's Oxlint and Oxfmt fixes.

## Update Nawet DS

Run the installer from the Mangosteen root to refresh the workspace package from Nawet DS's public `main`.

```sh
nawet-ds init packages/ds --framework effect-ui --no-css
```

The app imports components and styles from `ds`. The installer refreshes the package's `src/nawet` directory, records the upstream commit, and stops before overwriting local edits. Commit the refreshed source and any dependency changes.

## Cloudflare deployment

Configure Alchemy's Cloudflare profile once, then deploy to an explicit stage.

```sh
pnpm --filter @mangosteen/infra exec alchemy profile edit --add Cloudflare
pnpm deploy --stage prod
```

Deployment uses Cloudflare state and returns the web URL. To test the frontend through Alchemy's local runtime, run `pnpm --filter @mangosteen/infra dev`; local state lives under `infra/.alchemy/`. Normal development through Portless runs without Cloudflare credentials.

Nix is required to validate and enter the flake shell. JavaScript checks can also run under a compatible existing Node runtime.

## Why the flake exists

`flake.nix` defines the development tools; `flake.lock` pins the exact nixpkgs revision that supplies them. Together they give local development and CI the same Node and pnpm versions without changing your system installation. `pnpm-lock.yaml` separately pins the JavaScript dependencies. Nix is a development tool here; the frontend is deployed to Cloudflare.

The shell selects `nodejs_26`; the locked nixpkgs revision fixes its exact version. It reads the pnpm version from `package.json` and fetches that release with a separate checksum for Linux x64, Linux ARM64, and Apple Silicon, because the locked nixpkgs supplies an older pnpm release. The `.envrc` can load the shell automatically when using direnv.

To upgrade Node, run `nix flake update nixpkgs`, check the new `nodejs_26` version (or choose a newer major), and update the `package.json` engine requirement, Node types, and this documentation as needed. For pnpm upgrades, update `packageManager` and the flake's binary checksums. Regenerate the pnpm lockfile when dependency pins change, then verify:

```sh
nix flake check --all-systems --no-build
nix develop --command pnpm install --frozen-lockfile
nix develop --command pnpm typecheck
nix develop --command pnpm check
nix develop --command pnpm build
```
