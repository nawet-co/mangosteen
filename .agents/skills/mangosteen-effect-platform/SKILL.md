---
name: mangosteen-effect-platform
description: Bootstrap and evolve Mangosteen, a focused typing practice app built with Effect end to end, Vite+, pnpm workspaces, Ultracite with Oxc, a Nix flake, and Alchemy on Cloudflare. Use for changes to its typing experience, Effect UI, shared API, backend, tooling, or infrastructure.
---

# Mangosteen Effect Platform

Use Effect for the frontend and backend, with shared Effect schemas and API definitions. Use pnpm workspaces for dependencies, Vite+ for frontend development and builds, Ultracite with Oxlint and Oxfmt for code quality, a Nix flake for the exact Node version, and Effect based Alchemy for Cloudflare infrastructure.

## Before making changes

Read the project's instructions, manifests, lockfiles, and scripts. Follow the versions already pinned. For a new workspace, choose a stable Effect 4 version compatible with the selected Alchemy release and any Effect UI snapshot. Check the resolved package versions, peer ranges, and export maps together before copying examples.

Use `/home/abbes/.local/share/effect` as a source reference. Check the version in `packages/effect/package.json` and look for the nested checkout at `/home/abbes/.local/share/effect/effect`. The outer checkout reviewed here was a v4 beta with `effect/unstable/httpapi` exports, while the nested stable v4 checkout exposes `effect/http-api`. Use upstream source and docs that match the installed release when the local checkout differs. Read [architecture sources](references/architecture-sources.md) for the relevant examples and integration docs.

## Workspace boundaries

For a new workspace, start with this layout and adapt it to the repository as it grows.

| Location | Responsibility |
| --- | --- |
| `apps/web` | Vite+ browser app, typing UI, browser services, and API client wiring |
| `apps/server` | Effect HTTP handlers, application services, persistence adapters, and Worker entrypoint |
| `packages/api` | Browser safe Effect schemas, `HttpApi` definitions, and shared client construction if useful |
| `infra/` | Alchemy stack entrypoint, stage and state configuration, and Cloudflare resource composition |

Both apps depend on `packages/api` through its workspace exports. Keep Worker bindings, credentials, storage implementations, and deployment code outside that package. Extract a `packages/typing` package when both apps need the same scoring or session rules. Keep other feature code in the app that owns it until a shared package has a consumer.

## Effect and HTTP

- Use ordinary functions for deterministic rules. Use Effect for I/O, resource lifecycles, and workflows that compose typed failures or require runtime capabilities. Define Effect 4 services with `Context.Service` when a capability needs a dependency boundary. Capture dependencies in the implementation's `Layer` and compose the graph at runtime entrypoints. Keep request data and request scoped resources in the request lifecycle.
- Use `HttpApi` as the default public API. Define requests, successes, and expected errors with Schema in `packages/api`. Implement server handlers against that contract and derive the browser client from it. Provide the fetch transport and public API URL in the browser app. Consider Effect RPC for a separate interface only when its transport fits the feature.
- Keep handlers focused on transport and authorization. Pass decoded input to the service or domain function, map expected failures to declared API errors, and use the contract to encode responses. Keep unexpected failures observable on the server. Supply alternate Layers for capabilities that need an in-memory or local implementation.

## Frontend and typing sessions

- For the first frontend, prefer exploring Effect UI because it shares Effect's service and testing model. The launch article describes preview snapshots. If using one, pin the UI packages to the same commit and check the snapshot's Effect peer requirements. Follow the installed guide and the launch examples. Keep the typing rules and API contract independent of the UI package so preview API changes stay local.
- Give each Effect UI component its own Model, Messages, pure update, and view. Use Commands for operations such as submitting a result and Subscriptions for ongoing input such as a timer stream. Choose cancellation behavior when starting a new run or leaving a route. Keep per-keystroke state local to the browser.
- Make scoring a deterministic function of accepted input, prompt, and elapsed time. Define when timing starts and ends, how corrections count, and what units the API uses. Use a monotonic browser clock for elapsed time and account for composition input and keyboard focus. Before adding ranked results, define what evidence the server can validate. A browser supplied score or reconstructed event stream alone cannot establish that a human typed it.

## Alchemy and Cloudflare

- Manage resources and deployments with Effect based Alchemy. Compose the stack in `infra/` and wire the backend's Worker and binding Layers at its entrypoint. Keep request handling and request bound I/O inside the Worker handler. Alchemy also evaluates the Worker's construction Effect during deployment. For `HttpApi`, follow Alchemy's Worker adapter example for the installed version and build the router at the runtime boundary.
- For a Vite build Alchemy can load directly, use its Vite Website resource with the web package as `rootDir`. Alchemy adds its own Cloudflare Vite plugin. If the build needs an explicit Vite+ command, use Alchemy's StaticSite resource for static output instead. Use `alchemy dev` for local Worker and binding integration.
- Configure stages and the state backend explicitly when adding deployment. Keep secrets in runtime bindings and treat `VITE_*` as public. Choose the browser's API routing early. Use a relative URL for a same-origin deployment, or configure a public API origin and intentional CORS for separate origins.
- Add storage as needed by the product. D1 is a starting point for relational result history. Keep migrations with the persistence code, and make retried submissions idempotent when adding writes. Consider Durable Objects when a feature needs coordinated live room state.

## Toolchain

- Pin Node through `flake.nix` and `flake.lock`. Keep local and CI pnpm versions aligned with the project's package manager pin. Select Node and pnpm versions that satisfy the pinned toolchain's requirements. Use `pnpm-workspace.yaml`, explicit `workspace:*` dependencies, and a committed `pnpm-lock.yaml`. Use frozen installs in CI.
- Use the project local Vite+ CLI and its documented Vite alias for the installed release. Keep the Vite+ package and its managed Vite versions aligned when changing either. Let the flake provide Node for local commands and CI.
- Use one workspace configuration for Ultracite's Oxc presets. Use `ultracite check` and `ultracite fix` in the package scripts unless the project has verified that Vite+'s checks use the same presets. Configure type checking explicitly since a Vite build and an Oxc lint pass serve different purposes.
