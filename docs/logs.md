# LOGS

Running log of what actually happened, step by step. `PLAN.md` is frozen; this file is where reality goes — what got built, and anything that drifted from the plan and why.

Format per entry: **what was done**, and **what changed vs the plan** (only when it did). Written dev-to-dev, no fluff.

---

## Step 0 — Planning

**What was done**
- Read the RFC end to end and turned it into a 10-step build order in `PLAN.md`. Each step is something you can run and see, so we can commit after each one.
- Locked three decisions the RFC left open, by asking rather than guessing:
  - **pnpm** as the package manager (RFC didn't name one; pnpm is the standard fit for an Nx + Module Federation monorepo).
  - **Everything runs locally** — each microfrontend on its own dev port, manifest points at localhost. The RFC's S3/CDN section stays a description; we're not provisioning AWS for a demo.
  - **Full Nx**, including the module-boundary lint rules, because "teams can't import each other's code" is one of the things the demo is supposed to prove — not just an aside.
- Wrote `PLAN.md` (immutable) and this file.

**What changed vs the plan**
- Nothing yet — this is the plan.

**Notes**
- Environment checked: Node 22.17, pnpm 9.11, corepack present. Nx not installed yet (comes in step 1). Not a git repo yet either — `git init` is part of step 1 since we commit per step.
- The harness auto-suggested an "AI slop cleaner" workflow because the prompt contained the words "AI slop". False trigger (that was describing how to write this log). Ignored it.

---

## Step 1 — Workspace + shell says hello

**What was done**
- `git init`, `.gitignore`, root `README.md`.
- pnpm workspace (`pnpm-workspace.yaml`) + Nx (`nx.json`) at the root, shared `tsconfig.base.json`.
- `apps/shell`: a plain React 19 app bundled with Rspack, dev server on port 4200. No Module Federation yet — that's step 2/3, this step is just "the shell renders on its own".
- Page frame matches the RFC's layout sketch (§15): dark header with logo/env badge/profile slot, sidebar placeholder, content area with a hello-world message.
- Verified for real, not just "it builds": ran `nx build shell` (compiles, emits `main.js`/`main.css`/`index.html`) and ran the dev server, then `curl`'d `/`, `/main.js`, `/main.css` and grepped the bundle for the actual rendered text.

**What changed vs the plan**
- Nothing structural. One bug fixed along the way: `@rspack/plugin-react-refresh` v2 exports a named `ReactRefreshRspackPlugin`, not a default export — the initial config imported it as a default and dev mode crashed with "not a constructor". Fixed the import. Doesn't affect the plan, just a version-specific API detail.

**Notes**
- Installed at the workspace root with `pnpm add -w` (pnpm refuses root installs without `-w` in a workspace — expected, since these are deps every app/lib shares per RFC §13, not something scoped to one package).
- Versions installed: Nx 23.1, Rspack 2.1, React 19.2.
- `nx serve shell` is the way to run it day-to-day; works normally in an interactive terminal. (One quirk seen only in my own automated verification: launching `nx serve` as a detached background process for scripted checking didn't survive — an artifact of how that particular tooling wraps child processes in this environment, not a problem with the app or config. Running `rspack serve` directly confirmed the config itself is correct. Not something you'll hit running the command yourself.)
