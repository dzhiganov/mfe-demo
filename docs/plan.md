# PLAN — Microfrontend Backoffice Demo

**Status:** Immutable. Once written, this file does not change.
Anything that deviates from this plan during implementation is recorded in `LOGS.md`, not here.

Source of truth for _what_ we build: `docs/rfc.md`.
This plan is the _ordering_ of that work into shippable steps.

---

## Ground rules

- Every step is end-to-end: after it, there is something you can run and see working. No "half a step".
- We stop after each step, verify it by hand, and commit. One step = one (or a few) commits.
- Decisions locked before we started (see `LOGS.md` step 0 for the reasoning):
  - **Package manager:** pnpm
  - **Serving:** everything runs locally. Each microfrontend has its own dev port; the manifest points at `localhost` URLs. Real S3/CDN is out of scope (RFC §14 stays a description, not something we provision).
  - **Nx:** full Nx workspace, including module-boundary lint rules and `affected`, because boundary enforcement is part of what the demo is meant to show (RFC §5, §14).
- React 19, Rspack, Module Federation 2.0 — taken straight from RFC §4, not re-decided.

---

## Steps

### Step 1 — Workspace + shell says hello

**Goal:** clone-and-run gives you a shell app in the browser.

- `git init`, `.gitignore`, top-level `README`.
- Nx workspace on pnpm.
- `apps/shell` — React 19 app built with Rspack, showing a hard-coded page frame (header + sidebar + empty content area) and the words "Backoffice".
  **Verify:** `pnpm nx serve shell` → open the port → see the frame.
  **RFC:** §4, §5 (shell), §15 layout.

### Step 2 — Two microfrontends run on their own

**Goal:** each team's app runs standalone, no shell involved.

- `apps/user-mgmt` and `apps/order-mgmt` as Module Federation remotes (Rspack + MF 2.0), each exposing its root component.
- Standalone dev entry for each: run it alone, see its own "Users" / "Orders" hello page (RFC §1 "standalone mode").
  **Verify:** serve each on its own port → see each page independently.
  **RFC:** §4, §5 (teams A/B), §1 standalone.

### Step 3 — Shell loads microfrontends through the manifest

**Goal:** the shell discovers and mounts the MFs at runtime, with nothing about them hard-coded.

- `manifest.json` (local URLs) listing name / entry / route / navLabel (RFC §6).
- Shell reads the manifest at startup, `registerRemotes()`, builds the sidebar from it.
- React Router top-level routes `/users/*` and `/orders/*`; on navigation the shell `loadRemote()`s and renders the MF in the content area.
  **Verify:** run shell + both MFs → click sidebar → the right MF mounts inside the shell frame.
  **RFC:** §6, §4 (routing), §10.1 (URL owns routing).

### Step 4 — Shared libraries wired in

**Goal:** the three shared libs exist and are actually consumed, with singletons configured.

- `libs/contracts` — shared types + the typed event-bus wrapper (RFC §10, §11).
- `libs/ui` — design tokens (CSS variables) + a couple of Radix-wrapped components (RFC §8).
- `libs/auth-session` — session store as an MF singleton, `index.ts` (read) / `internal.ts` (write) split (RFC §7).
- MF `shared` config: react, react-dom, react-router-dom, auth-session as `singleton + strictVersion` (RFC §13).
  **Verify:** shell + MFs all build and run; an MF renders a `libs/ui` component and imports a `libs/contracts` type; shell writes session, MF reads it back (proves the singleton).
  **RFC:** §7, §8, §11, §13.

### Step 5 — Login, session, and mocked auth

**Goal:** a real login flow end to end, against a mocked backend.

- MSW mock: `POST /login` accepts test creds, returns fake JWT + `{ id, name, roles }` (RFC §7, §15).
- Shell owns the flow: login form → `_setSession` → session restore on page reload (mocked "restore") before any MF mounts.
- MFs show the logged-in user's name via `useSession()`; they never see the token.
- Route guarding as a UX measure (RFC §7 rule 3).
  **Verify:** log in as `admin` → see name in header → reload → still logged in. Log out → back to login.
  **RFC:** §7, §9 (session), §15.1.

### Step 6 — The actual feature screens

**Goal:** both microfrontends do their real job with data and roles.

- `user-mgmt`: users table (filters + pagination via TanStack Table), user detail page, activate/deactivate, role assignment.
- `order-mgmt`: orders table, order detail, refund + cancel.
- Each MF: its own QueryClient (TanStack Query), its own MSW handlers, its own Zustand store for internal state (RFC §9).
- Role-based UI: `admin` sees action buttons; `viewer` gets read-only — same code, difference from `useSession()` (RFC §15.2).
  **Verify:** tables load and paginate; as `admin` the action buttons show, as `viewer` they don't.
  **RFC:** §5, §8, §9, §15.2.

### Step 7 — Microfrontends talk to each other via events

**Goal:** one event, two independent consumers, no direct coupling.

- Deactivating a user in `user-mgmt` emits `user:deactivated` (RFC §10).
- Shell's notification center consumes it and shows a header notification.
- `order-mgmt` consumes the same event and invalidates that user's orders.
  **Verify:** deactivate a user → notification appears in the shell header AND the orders list reacts, with no import between the teams.
  **RFC:** §10, §15.3.

### Step 8 — One broken microfrontend can't take down the app

**Goal:** failure isolation is visible.

- Wrap each MF mount point in an error boundary + `Suspense` (RFC §12).
- Demonstrate: put a wrong entry URL for `order-mgmt` in the manifest.
  **Verify:** Orders area shows "temporarily unavailable" + retry; shell, sidebar, and Users all keep working.
  **RFC:** §12, §15.4.

### Step 9 — Boundaries enforced by the tooling

**Goal:** the architecture's rules are machine-checked, not just documented.

- Nx module-boundary lint tags: a team importing another team's code is a lint error; teams may only import from `libs/*` (RFC §5, §8 styling rules).
- `nx affected` wired so only impacted projects lint/build/test.
- Lint rule: only the shell writes global CSS.
  **Verify:** add a deliberate cross-team import → lint fails. `nx affected` after touching one MF only picks that MF.
  **RFC:** §5, §8, §14.

### Step 10 — Prove "adding a team is config, not code" (capstone)

**Goal:** demonstrate the core selling point of the whole design.

- Add a third microfrontend `audit-log` (Team C from the RFC), minimal screen.
- Onboard it by adding one manifest entry — show the shell repo/code is otherwise untouched.
- It subscribes to `user:deactivated` to show events need no central change.
  **Verify:** `audit-log` appears in the sidebar and works, and the diff to the shell is zero (only the manifest changed).
  **RFC:** §6, §10, §15.5, §16.

---

## Out of scope (RFC §3, confirmed)

End-to-end test strategy, error monitoring (Sentry), a real auth server, real S3/CDN provisioning. Mentioned so it's clear these were left out on purpose, not forgotten.
