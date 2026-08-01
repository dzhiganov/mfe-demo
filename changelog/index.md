# Changelog

# 01 — Workspace and shell

1. Build plan
2. Resolved open question:

- pnpm as the package manager,
- running locally instead of real S3/CDN (for testing)
- Nx boundary lint rules

3.  Set up:

- pnpm + Nx monorepo
- Shell app — React 19 app on Rspack

4. Along the way we fixed one small version-specific issue with the React Refresh plugin's exports, nothing that changed the plan.

# 02 — Users and orders apps

1. Added the two team microfrontends. Right now each just shows its own hello page when run standalone (Users on port 4201, Orders on 4202).
2. Along the way we renamed the apps from the RFC's suggested `user-mgmt`/`order-mgmt` to plain `users`/`orders` — naming only, nothing architectural.
3. We also hit a problem where a fresh `pnpm install` pulled the newest TypeScript version that broke the type-generation tooling, so we came back to the latest stable 5.x line.

# 03 — Shell loads microfrontends through the manifest

1. The Shell App now actually loads MFs at runtime — it reads a local manifest file listing each microfrontend's name, route and remote URL, builds its sidebar from that, and dynamically fetches and mounts whichever one a user navigates to.
2. We also added a single `pnpm dev` command to run the shell and both MFs together.

# 04 — Added shared libs (auth, contracts and UI-kit)

1. Added 3 new libs

- libs/contracts — shared types (User, Role) + the typed event-bus helper.
- libs/ui — design tokens (CSS variables) + a Button and a Radix-wrapped Tooltip.
- libs/auth-session — the session store, includes a read-only part (useSession(), usable by microfrontends) and a write-only part (_setSession, usable only by the shell).

2. Along the way: fixed a Module Federation type-generation bug, and renamed the library scope from the RFC's placeholder @myorg to @advancedfrontend.

# 05 — Added login screen and fake authentication

- Login screen — email + password, pre-filled with a working test account.
- Mocked backend via MSW: POST /login checks credentials against two test accounts (admin@example.com → admin, viewer@example.com → viewer) and returns a fake token + user.
- The app is now gated on login — shell shows the login form until a user is signed in.
- Logout link that clears the session.
- Session survives a real page reload — solved with a workaround* since MSW can't fake real httpOnly cookies.

* The shell stores just the logged-in user's identity (not the token) in sessionStorage, purely so the mocked "restore session" call knows who to reissue a token for — the token itself still only ever lives in memory, never touching any persistent storage.

# 06 — Users and orders feature screens

1. Users - added a searchable, filterable, paginated table of accounts plus a detail page, with admins able to activate/deactivate people and change their role;
2. Orders - added the same pattern for orders, with admins able to refund or cancel.
3. Each team got its own data store (its own mock backend, its own local state for filters), and since both now need their own mocked endpoints running inside the same shell page at once, each one exposes its mock handlers the same way it exposes its screen, so the shell can combine them into a single backend instead of two mock servers.

# 07 — Cross-microfrontend events

Deactivating a user now triggers notifications. Also it refreshes Orders table.

# 08 — Failure isolation

1. Every microfrontend mount point in the shell now has a error boundary + loading state. If a microfrontend fails to load or crashes, you see "This section is temporarily unavailable" with a Retry button instead of a broken page.
2. Along the way, testing this for real (not just the happy path) turned up three bugs, all fixed:

- The shell's startup was loading all microfrontends' mock data in a way that failed _entirely_ if even one was broken — a single bad manifest entry could stop the whole app from booting, before any error boundary could help.
- Switching from the broken microfrontend to a working one kept showing the _old_ error message — React was reusing the same component slot across routes.
- The Retry button didn't actually retry — Module Federation keeps its own hidden cache of failed loads that needed clearing too.

# 09 — Boundaries

1. Teams can no longer import each other's code, or the shell's — it's now a lint error - `@nx/enforce-module-boundaries`. So `users` and `orders` may only import from libs/* (shared) — never from each other, and never from the shell. The shell can't reach into `users/orders` source either.
2. Only the shell is allowed to write global CSS; a microfrontend importing a plain `.css` file also fails lint now.
3. `nx affected` now actually works for the shared libs too, since they're registered as Nx projects.

# 10 — Adding a new app, fix a bug with parallel runnung

1. Added a third microfrontend, Audit Log (Team C).
2. Audit Log listens for the same "user deactivated" event Orders already reacts to, and shows a running log.
3. Fixed `npm run dev`: it now only started 3 of the 4 apps, because Nx's `--parallel` defaults to 3 concurrent tasks. Made it explicit (`--parallel=4`) so all four dev servers actually start.
