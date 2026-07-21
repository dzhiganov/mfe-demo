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

---

## Step 2 — Two microfrontends run on their own

**What was done**

- `apps/users` and `apps/orders`: each a React 19 app on Rspack, each configured as a Module Federation 2.0 remote that exposes its root component (`./Root`) and generates a `remoteEntry.js` plus TypeScript type declarations for what it exposes.
- Each has its own standalone entry (`main.tsx` → `bootstrap.tsx` → mounts `Root` into `#root`), so running one alone with no shell present shows its own hello page — "Users" for Team A, "Orders" for Team B (RFC §1 standalone mode).
- Dev ports: users on 4201, orders on 4202 (shell stays on 4200).
- Used `@module-federation/enhanced`'s `/rspack` build, which is the actual "Module Federation 2.0" package the RFC's tech-stack table refers to (as opposed to Rspack's older built-in federation plugin) — this is what gives us the auto-generated types for exposed components (RFC §4).
- Verified for real: production build of both (clean compile, `remoteEntry.js` + type declarations generated), then ran both dev servers and loaded them in an actual headless Chromium browser (not just curl) to confirm they mount and render in the DOM, not just that the JS source contains the right strings.

**What changed vs the plan**

- Folder/app naming: the RFC's repository layout (§4) and `PLAN.md` both say `user-mgmt` / `order-mgmt`. Renamed to `apps/users` and `apps/orders` (project names, ports, script names, MF container names all follow) — dropping the `-mgmt` suffix, at Dima's request. Purely a naming choice, no behavior or architecture change. `PLAN.md` itself stays untouched since it's frozen; this is the record of the deviation.
- Otherwise nothing structural — this step is exactly what was scoped: two standalone remotes, no shell wiring yet (that's step 3).

**Notes**

- Real bug hit and fixed: `pnpm add typescript` pulled in TypeScript 7.0.2, which is a brand-new major version (not a fluke — it's genuinely `latest` on npm as of now) that removed the `baseUrl` compiler option outright. The Module Federation type-generation plugin auto-generates a tsconfig that uses `baseUrl`, so builds failed with `TS5102: Option 'baseUrl' has been removed`. The wider Nx/Rspack/Module-Federation ecosystem isn't caught up with TS7 yet, so pinned `typescript` down to `5.9.3` (latest stable 5.x) instead of chasing compatibility issues on a demo. This is a dependency-version decision, not a plan change.
- False alarm during verification, worth recording so it doesn't look like a bug later: my first browser check of the orders app showed a blank page and looked broken. It wasn't — Rspack's dev server compiles each chunk lazily on first request, so the very first load of a fresh chunk can take a few seconds longer than a normal page load. A longer wait showed it rendering correctly. Nothing to fix, just a timing quirk of dev mode you may notice on the first load of a microfrontend each time you restart its dev server.

---

## Step 3 — Shell loads microfrontends through the manifest

**What was done**

- `apps/shell/public/manifest.json`: the local stand-in for the RFC's S3-hosted manifest (§6) — lists each microfrontend's name, its `remoteEntry.js` URL, its route, and its sidebar label.
- On startup the shell fetches that manifest, then calls `registerRemotes()` from `@module-federation/runtime` with the entries it finds — nothing about `users` or `orders` is hard-coded into the shell's build.
- Sidebar is generated from the manifest (one link per entry); React Router owns the top-level routes (`/users/*`, `/orders/*`), and navigating to one calls `loadRemote()` to fetch and mount that microfrontend's exposed `Root` component in the content area.
- The shell is now itself a Module Federation host (previously it was a plain app) so it can share one copy of `react`, `react-dom`, and `react-router-dom` with whatever it loads, per RFC §13.
- Verified for real, end to end, with a scripted headless-browser session (not just curl): loaded the shell with all three dev servers running, confirmed the sidebar shows "Users"/"Orders" from the manifest, clicked between them and watched the content area swap to the right microfrontend, and did a hard page reload on `/orders` directly to confirm the remote registration also works on a fresh load, not just client-side navigation. No console or page errors, including no duplicate-React warnings, which confirms the singleton sharing is actually working and not silently loading two copies.
- Bonus proof the RFC's "type-checked cross-MF calls" claim (§4) is real, not aspirational: after registering the remotes, Module Federation's tooling auto-downloaded TypeScript type declarations for `users/Root` and `orders/Root` from the running dev servers into the shell's project. Confirmed it's a generated artifact (gitignored), not something to hand-maintain.

**What changed vs the plan**

- Nothing structural — exactly what step 3 scoped: manifest-driven discovery, sidebar from manifest, routing to the right microfrontend. No shared libraries yet (`libs/auth-session`, `libs/ui`, `libs/contracts` are step 4).

**Notes**

- Hit a leftover-process issue during my own verification, not a bug in the app: dev servers from earlier testing sessions were still holding ports 4200–4202, so the new ones failed to start with `EADDRINUSE`. Killed the stale processes and restarted cleanly. Worth knowing if you ever see the same error running these commands yourself after a crashed session.

---

## Step 4 — Shared libraries wired in

**What was done**

- `libs/contracts`: `User`/`Role` types and the `AppEvents` type + the typed event-bus wrapper (`emit`/`on`) from RFC §10/§11. Not consumed by the event bus yet (that's step 7) but the `AppEvents` type is already used for real in `orders`.
- `libs/ui`: a small set of design tokens (CSS variables for color/spacing/font-size, RFC §8) plus two components built on them — a plain `Button` and a `Tooltip` wrapping Radix's headless tooltip primitive, proving the "headless library + our styling" pattern the RFC describes.
- `libs/auth-session`: the session store as a Module Federation singleton, split exactly as RFC §7 describes — `state.ts` holds the actual module-scope variable, `internal.ts` (write access) is only ever imported by the shell, `index.ts` (read-only `useSession()` hook) is what's shared with microfrontends. Scoped down for this step to just the user object — the token itself and the API client are deliberately deferred to step 5, where there's an actual login flow and a mocked endpoint to use them for.
- All three libraries are plain TypeScript source, not separately built/versioned packages — each app resolves `@advancedfrontend/contracts`, `@advancedfrontend/ui`, `@advancedfrontend/auth-session` (and `@advancedfrontend/auth-session/internal`, shell-only) to the real source files via a path alias in both `tsconfig.base.json` (for type-checking) and each app's `rspack.config.js` (for bundling). No pnpm workspace package linking needed for this — simpler, and guarantees there's exactly one file behind each import, which matters for the singleton to actually be one thing.
- Wired the actual usage: the shell writes a session at startup and shows the signed-in name in its header; `users` reads that same session via `useSession()` and renders a `libs/ui` `Button`; `orders` imports the `AppEvents` contract type and renders a `libs/ui` `Tooltip` whose content is built from a value typed by that contract.
- Verified for real, with a scripted browser session: the shell's header showed the session-writer's name, and — critically — the `users` microfrontend, running as a separately built, separately loaded bundle, showed the exact same name without the shell passing it as a prop. That's the actual proof the singleton sharing works across the Module Federation boundary, not just within one bundle. Also checked the `Button` renders, the `Tooltip` shows the contract-typed text on hover, and there were zero console/page errors throughout.

**What changed vs the plan**

- Library scope name: partway through this step, changed the shared-library import scope from the placeholder `@myorg/...` (lifted straight from the RFC's own code snippets) to `@advancedfrontend/...`, at Dima's request. Renamed everywhere it had already been used (six files) before it spread further. Naming only.
- `libs/auth-session` ships without the token or the API client this step (see above) — the plan's own step-4 verification bullet only asks for "shell writes session, MF reads it back," which this satisfies; the token/API client naturally belong with step 5's login flow instead of being built now with nothing to call.

**Notes**

- Real, non-obvious bug hit and fixed: once an exposed remote component (`Root.tsx`) imports something from outside its own app folder (our `libs/*`), Module Federation's type-generation step fails with `TS6059: File ... is not under rootDir`. The dts-plugin auto-locks `rootDir` to the exposed file's own `src/` directory unless the app's _own_ tsconfig explicitly sets one — so the fix was adding `"rootDir": "../.."` to `apps/users/tsconfig.json` and `apps/orders/tsconfig.json`, pointing it at the repo root so the shared libs fall inside it too. Found this by reading the dts-plugin's actual source rather than guessing.
- Deliberate structural choice, not a bug: `users` and `orders`' rspack configs only get an alias for `@advancedfrontend/auth-session`, not `@advancedfrontend/auth-session/internal`. If a microfrontend's source ever tried to import the write API, the build would fail outright (no matching alias) rather than silently succeeding — a real, build-time version of the RFC's "microfrontends cannot import the write API" rule (§7), not just a convention on paper.
- Minor deliberate duplication: `libs/ui`'s `tokens.css` is imported by the shell (as RFC §8 describes — the shell loads it once, globally) but each microfrontend's own standalone entry also imports it, purely so `Button`/`Tooltip` aren't left unstyled when a microfrontend is run alone in dev (RFC §1 standalone mode). Harmless — it's the same static CSS custom properties either way — but worth knowing this is an addition beyond the letter of §8, done for local dev experience.
- Follow-up cleanup: the `@myorg` → `@advancedfrontend` rename only caught the import scope, not the CSS class names inside `libs/ui`'s components (`myorg-button`, `myorg-tooltip`, `myorg-tooltip-arrow`), since those are plain string literals, not import specifiers. Dima caught this. Renamed to `uikit-*` instead of carrying the org name into every class name — simpler, and there's no actual collision risk to guard against since `libs/ui` is the only thing that ever writes these particular classes.

---

## Step 5 — Login, session, and mocked auth

**What was done**

- Real login screen (`apps/shell/src/auth/LoginForm.tsx`): email + password, pre-filled with a working test account, shows an error on bad credentials.
- MSW now actually mocks a backend: `POST /login` checks the submitted credentials against two test accounts (`admin@example.com` → admin role, `viewer@example.com` → viewer role, both password `password`) and returns a fake token + user object, exactly as RFC §7/§15 describe.
- `libs/auth-session` grew the pieces step 4 deliberately left out: the actual `token` (never exported from the read-only `index.ts`, exactly as RFC §7 requires) and a small `api` client living in the same file so it can read that private token directly and attach it to requests — nothing calls it yet, that starts in step 6.
- The whole app is now gated on being logged in: the shell shows the login form until a session exists, then shows the normal header/sidebar/content frame. No route past that gate needed extra guarding for this step — RFC §7 rule 3 already says this kind of gating is a UX nicety, not real security (the API rejecting bad tokens is the real boundary, which is out of scope without a real backend).
- A "Log out" link in the header clears the session and drops you back to the login screen.
- Verified for real, with a scripted browser session covering everything the plan's verification bullet asked for and then some: fresh load shows the login form (no sidebar); logging in as admin shows "Ada Admin" in the header; navigating into `users` shows that same real name (not a placeholder this time); a genuine full-page reload keeps you logged in; logging out returns to the login screen; a reload after logging out correctly stays logged out; logging in as the viewer account works too; and a wrong password shows the error message instead of silently doing nothing.

**What changed vs the plan**

- Nothing structural — this is exactly step 5's scope (RFC §7, §9, §15.1). The one thing worth calling out is _how_ "reload → still logged in" was made to work at all, since it isn't obvious from the RFC alone (see notes below).

**Notes**

- The RFC is explicit that the token lives only in memory and a reload loses it, restored via "a mocked 'restore session' call" whose production equivalent is an httpOnly refresh cookie the browser attaches automatically. That mechanism can't actually be simulated here: MSW intercepts requests inside a Service Worker, and browsers deliberately ignore `Set-Cookie` headers on Service-Worker-synthesized responses, so there's no way to fake a real httpOnly cookie in this demo. The practical stand-in: after a successful login, the shell stores the _user object_ (not the token — just who's logged in, the same information microfrontends can already read) under a demo-only key in `sessionStorage`, purely so a mocked `POST /session/restore` call knows which account to reissue a fresh token for on the next page load. This is a deliberate, documented simplification of the RFC's real design, not a shortcut on the actual security property RFC §7 cares about — the token itself never touches `sessionStorage`, `localStorage`, or any persistent client storage; it still only ever lives in `libs/auth-session`'s in-memory module state.
- MSW's browser worker needed a generated `mockServiceWorker.js`, added to `apps/shell/public/` via `npx msw init` (a real file the app needs at runtime, not a build artifact — it's committed, not gitignored).

---

## Step 6 — The actual feature screens

**What was done**

- `users`: a real table (search + status filter + pagination via TanStack Table, backed by TanStack Query) over 100 seeded fake accounts, plus a detail page. Admins can activate/deactivate a user and change their role; viewers see the same screens with no action controls at all.
- `orders`: same pattern — table with search/status filter/pagination over 60 seeded fake orders, plus a detail page. Admins can refund or cancel a pending/completed order; viewers get a read-only view.
- Both microfrontends now have real nested routing of their own (an index route for the table, `:id` for the detail page), nested inside the shell's `/users/*` and `/orders/*` — this is the first step where that mattered, so `react-router-dom` was added to both apps' shared config as a singleton (previously only the shell used it).
- Each microfrontend got its own `QueryClient` (mounted in its own `Root.tsx`), its own Zustand store (table filters/pagination — internal-only state per RFC §9), and its own MSW mock handlers for its own domain's endpoints (`/api/users/*`, `/api/orders/*`) — each team's data is a separate in-memory "database" that only resets when that app's dev server restarts.
- Role-based UI is literally the same component code for both roles — the only difference is `useSession().user?.roles.includes('admin')` deciding whether the actions column/buttons render at all (RFC §15.2).
- Verified for real: logged in as admin, confirmed both tables show 10 rows with a working Previous/Next pager (page 1 of 10 → page 2 of 10), confirmed the Actions column and detail-page action buttons are present; logged out and back in as viewer, confirmed the exact same Actions column is absent in both tables. Then actually clicked Deactivate on a user (row flips to "inactive", button flips to "Activate") and Refund on an order (status flips to "refunded", action buttons disappear) to prove the mutations really hit the mock backend and the table re-fetches — not just that the buttons are wired to something.

**What changed vs the plan**

- Nothing structural in scope — RFC §5/§8/§9/§15.2, exactly what step 6 asked for.

**Notes**

- Real architectural decision, not spelled out by the RFC: once _two_ microfrontends each need their own live MSW-mocked endpoints while composed inside one shell page, you can't just have each one independently call `setupWorker().start()` — MSW's browser integration is built around one worker per tab, and each app bundles its own separate copy of the `msw` package (it's deliberately not MF-shared, like everything in RFC §13's "not shared" list), so competing `setupWorker` instances in the same page would fight each other. The RFC also explicitly rules out the shell depending on microfrontend source directly, and rules out microfrontends depending on shell source (§7's "alternatives we rejected" — same logic applies here). The solution: each microfrontend now exposes `./mockHandlers` via Module Federation exactly like it exposes `./Root`, and the shell dynamically loads all of them at startup and starts the _one_ worker itself with everything combined. Each team still fully owns and defines its own handlers (RFC's "each microfrontend defines its own mock handlers," §15) — they're just aggregated at runtime instead of at each app's own build time.
- Per-team table styles use real hashed CSS Modules (`*.module.css`), matching RFC §8. First attempt used a global wildcard type declaration (`declare module '*.module.css'`) for TypeScript, which worked for the actual browser bundle but broke Module Federation's separate type-generation step: that step's own internal `tsc` run only "sees" files reachable by tracing real `import` statements, so a wildcard declaration that nothing imports is invisible to it no matter where it lives in the project — same root cause as step 4's `rootDir` bug, different symptom. The dts-plugin's own `additionalFilesToCompile` option (meant for exactly this) didn't work either. The actual fix: instead of one global wildcard declaration, add a specific sibling type file next to each `.module.css` file (`UsersTable.module.css.d.ts`, `OrdersTable.module.css.d.ts`), matching the import path exactly. TypeScript resolves that as an ordinary part of resolving the import itself — no separate "does the compiler happen to include this file" step involved, so it works regardless of how MF's type generation traces its file list. Confirmed the classes are genuinely hashed and distinct per team in both dev and production builds (`users-src_UsersTable_module_css-table` vs `orders-src_OrdersTable_module_css-table` in dev; opaque short hashes like `.L3adaL` in production).

---

## Step 7 — Microfrontends talk to each other via events

**What was done**

- Deactivating a user (from either the table row or the detail page) now emits `user:deactivated` through `libs/contracts`' typed event bus, carrying the deactivated user's name and the acting admin's name. `users` (Team A) doesn't import the shell or `orders` anywhere to do this — it just announces what happened, exactly as RFC §10 describes.
- The shell's header got a real notification center (bell icon + badge count + dropdown), subscribed to the same event, showing "User X was deactivated by Y" the moment it happens.
- `orders` (Team B) subscribes to the same event too and invalidates its own cached orders data, with a small on-screen banner confirming it refreshed because of that user. No import from `users` anywhere in `orders`' code either — same event, two completely independent reactions.
- Verified for real, following the RFC's own demo script rather than a simplified version of it: visited Orders once (so its cache and event listener exist), then went to Users — not Orders — and deactivated someone there. Confirmed the shell's notification bell shows the correct message immediately. Then navigated back to Orders and confirmed (by counting actual network requests, not just trusting a callback fired) that a brand-new `/api/orders` fetch happened automatically on arrival — proof the invalidation reached Orders' cache and was honored, even though Orders wasn't the screen you were looking at when the event fired.

**What changed vs the plan**

- Nothing structural — RFC §10, §15.3, exactly as scoped.

**Notes**

- Real correctness issue caught and fixed before it became a bug: my first version tied the query-invalidation listener to `Root`'s `useEffect`, meaning it would unsubscribe the moment you navigated away from Orders. Since the RFC's own walkthrough has you deactivate a user _from the Users screen_ — meaning Orders isn't mounted at that moment — that listener would've been gone by the time the event fired, and Orders' cache would silently go stale forever. Fixed by registering the cache-invalidation listener once at module scope (next to the `QueryClient`, which is itself module-scoped and persists for the page's lifetime regardless of which route is showing), while leaving only the transient on-screen banner tied to whether Orders happens to be mounted right now. This is the kind of bug that would only show up the first time someone actually followed the RFC's described user journey instead of testing the shortcut version, so it was worth catching now.

---

## Fix — blank page on a fresh load at a nested URL (e.g. a duplicated tab)

**What was done**

- Dima reported that duplicating a browser tab while on an order's detail page (e.g. `/orders/1`) loaded a blank page until manually reloaded. Reproduced it directly: the browser was resolving the shell's `<script src="main.js">` tag _relative to the current path_ (`/orders/1` → `/orders/main.js`, a 404) instead of to the site root, because `output.publicPath` was set to `'auto'`. `'auto'` only works out the correct base path for chunks loaded later through the bundler's own runtime — the very first script tag in the raw HTML has no such help and is just resolved by the browser like any other relative link.
- This isn't only a "duplicate tab" bug — the same thing happens on a hard refresh, a bookmarked link, or a shared URL, on any nested route with two or more path segments (`/orders/1`, later `/users/42`, etc.). A single-segment route like plain `/orders` happened to resolve correctly by coincidence, which is why it wasn't caught during step 7's testing.
- Fixed by setting `apps/shell/rspack.config.js`'s `output.publicPath` to `'/'` instead of `'auto'`. The shell is always the top-level page (never fetched as a remote by anyone else), so a fixed root path is correct and simpler than `'auto'` was ever buying it. `users` and `orders` keep `'auto'` — their chunks load through Module Federation's own runtime, which resolves correctly regardless of the host page's URL, so they were never affected.
- Verified by reproducing the exact scenario (log in, navigate to an order's detail page, open a real duplicate via `window.open` so `sessionStorage` propagates the same way a browser's "Duplicate Tab" does) before and after the fix — confirmed the 404 and blank page before, and an immediately-correct render with zero console errors after.

**Notes**

- Separately asked about: notifications not appearing in a _second, independent_ browser tab when a user is deactivated in the first one. That's expected given the current design, not a bug — `libs/contracts`' event bus uses `window.dispatchEvent`, which is scoped to one tab's JavaScript realm; two tabs never share a `window`, no matter what. Making notifications cross-tab would need a different mechanism (`BroadcastChannel` is the natural fit) added to the shared event-bus library — a real change to a foundational piece, not a bug fix, and not something the RFC asks for. Raised it as an open question rather than silently building it.
- Dima asked for cross-tab to be added. Done: `libs/contracts`' event bus now also posts to a `BroadcastChannel`, alongside the existing `window` event (kept as-is, so same-tab reactions are unaffected). `on()` listens to both; `BroadcastChannel` never delivers a message back to the tab that sent it, so there's no risk of a handler firing twice in the originating tab. Verified with two fully independent tabs (separate logins, separate navigation, no `window.open` relationship, no reload): deactivating a user in one tab now shows the notification and triggers the Orders cache refresh in the other, live.

---

## Step 8 — One broken microfrontend can't take down the app

**What was done**

- Every microfrontend mount point in the shell is now wrapped in a real error boundary + `Suspense` (RFC §12): `MicrofrontendErrorBoundary` catches a remote failing to load or throwing during render and shows "This section is temporarily unavailable" with a Retry button, instead of the whole page going blank.
- Demonstrated exactly the way the plan describes: put a wrong `entry` URL for `orders` into `apps/shell/public/manifest.json`, confirmed Orders shows the fallback while the shell frame, sidebar, header, notification bell, and Users all kept working completely normally — then put the correct URL back.
- Retry actually retries — clicking it clears the cached failed import and forces a fresh attempt, rather than just re-showing the same error.

**What changed vs the plan**

- Nothing in scope — RFC §12, §15.4, exactly as planned. Everything under "Notes" below is bugs found and fixed while actually testing this properly, not scope changes.

**Notes**

- Serious bug caught by testing this for real instead of trusting the happy path: the shell's bootstrap sequence eagerly loads _every_ microfrontend's mock handlers at startup via `Promise.all`, before anything renders (added back in step 6). `Promise.all` rejects as a whole the moment _any one_ of its promises rejects — so a single broken manifest entry was silently preventing the _entire app_ from booting, including the login screen, before any error boundary even had a chance to help. This is precisely the failure this step is supposed to prevent, just one layer earlier than expected. Fixed by switching to `Promise.allSettled`, logging a console error for whichever remote failed, and treating it as having no mock handlers rather than failing the whole boot.
- Second bug, found by actually switching _away_ from the broken microfrontend rather than only testing it in isolation: navigating from broken Orders to working Users kept showing the _Orders_ fallback. Both routes render a `<RemoteMount>` at the same position in the shell's route tree, so React treats switching between them as a prop update on one continuing component instance, not an unmount — the error boundary's `hasError` state (and this component's own retry-attempt counter) was carrying over across a completely unrelated route. Fixed by keying the boundary on `remoteName` as well as the retry attempt, so switching to a different microfrontend always gets a genuinely fresh boundary.
- Third bug, found while actually testing that Retry recovers from a real (temporary) failure rather than just checking that the button exists: clicking Retry after restarting the failed dev server still didn't recover. Clearing this component's own cache and remounting isn't enough — Module Federation's runtime keeps its own separate, undocumented global record of remote-entry script loads (`window.__GLOBAL_LOADING_REMOTE_ENTRY__`, keyed `"name:entryUrl"`), and a failed load stays cached there regardless of anything happening in React. Found this by reading the actual runtime source rather than guessing, and fixed it by clearing just that one remote's keys from the global record as part of retrying — not the library's own `resetFederationGlobalInfo()`, which resets everything including the shared react/react-dom singleton registration and would have been a much bigger hammer than needed.

---

## Step 9 — Boundaries enforced by the tooling

**What was done**

- `libs/contracts`, `libs/ui`, and `libs/auth-session` are now registered as real Nx projects (they had none of their own `project.json` before this — Nx didn't know they existed as distinct projects, which meant `nx affected` and any lint boundary rule couldn't reason about them at all). All tagged `scope:shared`.
- Added ESLint (flat config) with `@nx/enforce-module-boundaries`: `scope:users`, `scope:orders`, and `scope:shell` may only depend on `scope:shared` — a team importing another team's source, or the shell's, is now a real lint error, not just something written down in the RFC. `nx.json` registers `@nx/eslint/plugin` so every project gets a `lint` target automatically.
- Added a second rule scoped to `apps/users/**` and `apps/orders/**`: importing a plain (non-`.module.css`) stylesheet is a lint error, with `@advancedfrontend/ui/tokens.css` explicitly allowed (RFC §8 rule 1 — only the shell may write global CSS).
- Before turning that CSS rule on, converted the one place it would have immediately failed: `users` and `orders` each had a small `styles.css` for their root wrapper (`.mfRoot`) that predated CSS Modules being wired up (step 2). Converted both to real `Root.module.css` (using the same sibling-`.d.ts` technique from step 6), so the codebase is actually compliant with the rule being added, not just exempted from it.
- Verified all three of this step's claims directly, not just that the config exists: added a deliberate `apps/users` → `apps/orders` source import and confirmed `nx lint users` fails with `@nx/enforce-module-boundaries`; added a deliberate plain `.css` import in `apps/users` and confirmed it fails too; then, using a temporary commit undone afterward with `git reset --soft` (so it never touched the real history), touched only `apps/orders` and confirmed `nx show projects --affected` reported exactly `["orders"]` — not shell, not users, not any lib.

**What changed vs the plan**

- Nothing structural — RFC §5, §8, §14, exactly as scoped.

**Notes**

- Found and fixed two small pre-existing issues while getting a clean lint run across the whole repo (not part of the plan, just things a full lint pass surfaces that spot-checking wouldn't): the generated `mockServiceWorker.js` was being linted at all (now excluded — it's a vendored file, not something we wrote); and `LoginForm` had a leftover `onSuccess` prop that was always a no-op (the parent already re-renders on its own once `useSession()` picks up the new session) — flagged by `@typescript-eslint/no-empty-function`, and removed properly instead of just suppressing the warning, since it really was dead code.
- One `no-explicit-any` warning was _not_ "fixed" to `unknown` despite being flagged — that specific `any` (in both table components' column definitions) is load-bearing: switching it to `unknown` reproduces step 6's `rootDir`-style Module Federation DTS failure. Left it as `any` with a targeted `eslint-disable-next-line` explaining why, rather than trade a working build for a quieter lint pass.

---

## Step 10 — Prove "adding a team is config, not code" (capstone)

**What was done**

- Added a third microfrontend, `apps/audit-log` (Team C from the RFC), built the same way as `users`/`orders`: its own Rspack + Module Federation 2.0 remote, its own standalone entry, tagged `scope:audit-log`, exposing `./Root` and `./mockHandlers` (an empty handler list — this team has no backend of its own for this demo).
- It subscribes to the existing `user:deactivated` event from `libs/contracts`' event bus and renders a simple running list ("User X was deactivated by Y", with a timestamp) — no import of `users`, `orders`, or the shell anywhere in its code.
- Onboarded purely through config: one new entry in `apps/shell/public/manifest.json` (name, entry URL, route, nav label). Confirmed with `git status` that nothing under `apps/shell/src/**` changed — the sidebar, routing, and remote-mounting are all already generic over whatever the manifest contains, exactly as designed back in step 3.
- The only other touches were root-level tooling, not application code: `eslint.config.mjs` got one more `depConstraints` line (`scope:audit-log` may only depend on `scope:shared`, same rule every other team gets) and `package.json` got a convenience `serve` script — both scoped to the workspace's tooling, not to any app.
- Verified for real, with a scripted browser session covering the plan's own capstone script: logged in as admin, confirmed "Audit Log" appears in the sidebar (built from the manifest, nothing hard-coded); visited it once and saw the empty state; navigated to Users — away from Audit Log — and deactivated a user there; navigated back to Audit Log and confirmed the deactivation appeared, with the correct names and no console/page errors throughout. Also re-ran `nx build`/`nx lint` across the whole repo to confirm the new team's boundary tag is enforced and nothing regressed.

**What changed vs the plan**

- Nothing structural — RFC §6, §10, §15.5, §16, exactly as scoped.

**Notes**

- Two real, non-obvious things caught by testing this for real rather than just wiring it up:
  - The Module Federation container name (`ModuleFederationPlugin`'s `name`, used as `output.uniqueName` too) must be a valid JS identifier when using the default `var` library type — Rspack's build failed outright with `audit-log` as the name (hyphens aren't legal in a `var` declaration). Kept the folder, Nx project name, and manifest route as `audit-log` (hyphens are fine in Nx project names and JSON string values), but the actual MF container/manifest `name` key is `auditLog`. Everything else (`users`, `orders`) happened to avoid this only because their team names don't contain a hyphen — not something the RFC calls out, found by hitting the build error directly.
  - Exactly the same bug step 7 already found and fixed for Orders' cache invalidation, hit again here for the same underlying reason: my first version subscribed to the event bus inside `Root`'s `useEffect`, which unsubscribes the moment you navigate away from `/audit-log`. Since the whole point of this capstone's demo script is deactivating a user _while Audit Log isn't the screen you're looking at_, that listener would've missed the event every time. Fixed the same way as step 7: the actual `on('user:deactivated', ...)` call now lives at module scope in a small `store.ts`, appending to a plain array that survives regardless of whether `Root` is currently mounted; `Root` itself just reads that array via `useSyncExternalStore` so it re-renders correctly whichever way it's reached — a fresh mount, or one that was already showing when the event fired.
  - Third, and the one that actually mattered for anyone running this day to day: `npm run dev` (`nx run-many --target=serve --projects=shell,users,orders,audit-log --parallel`) silently started only the first three projects, never `audit-log`. First guessed this was Nx's project-graph cache not yet knowing about the freshly added `apps/audit-log/project.json`, and `nx reset` seemed to fix it — but that was a coincidence, since the fix at the time was actually starting `audit-log` as its own separate `nx serve` command, not through `run-many` again. Reproduced it properly afterward: it's `--parallel`, which defaults to **3** concurrent tasks when no number is given. Dev servers never exit to free a slot, so with three already running, a fourth project just sits queued forever. Fixed by making the `dev` script explicit (`--parallel=4`) in `package.json`.
