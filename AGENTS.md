# Mangosteen

Use the project skill at `.agents/skills/mangosteen-effect-platform/SKILL.md` for changes to this stack.

Use pnpm workspaces and the pinned versions in `pnpm-workspace.yaml`. Enter `nix develop` for the project toolchain. Run `pnpm typecheck`, `pnpm check`, and `pnpm build` for relevant changes. Use `pnpm fix` for Ultracite's Oxc formatting and lint fixes.

Keep the API contract in `packages/api` safe to import into the browser. Use the `effect-ui` Agent Reference checkout for Effect UI guidance and examples at the pinned snapshot.

This project declares references in `agent-reference.json` and `agent-reference.local.json`; `agent-reference status` lists them, and `agent-reference get <name>` checks one out and prints its path.
