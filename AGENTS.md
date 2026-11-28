# Mangosteen

Use the project skill at `.agents/skills/mangosteen-effect-platform/SKILL.md` for changes to this stack.

Use pnpm workspaces and the pinned versions in `pnpm-workspace.yaml`. Enter `nix develop` for the project toolchain. Run `pnpm typecheck`, `pnpm check`, and `pnpm build` for relevant changes. Use `pnpm fix` for Ultracite's Oxc formatting and lint fixes.

Keep the API contract in `packages/api` safe to import into the browser. Consult the installed Effect UI guide at `node_modules/@effect/ui/AGENTS.md` within `apps/web` when present, and the snapshot's source examples when needed.
