# RFC: Microfrontend Backoffice Platform

**Status:** Draft
**Author:** Dima
**Date:** 2026-07-18

---

## 1. Terminology

These terms are used throughout the document.

- **Microfrontend (MF)** — a part of the application (one business domain, e.g. User Management) that is developed and deployed by one team as a separate JavaScript bundle. In Module Federation documentation this is called a "remote". In this document we always say "microfrontend" or "MF".
- **Shell** — the container application. It renders the page frame (sidebar, header, footer), handles login, and loads microfrontends into the content area.
- **Module Federation (MF 2.0)** — a bundler feature that lets one running application load code from another separately built and separately deployed application, in the browser, at page load. This is what makes independent deploys possible: the shell does not contain the microfrontends' code and does not need to be rebuilt when they change.
- **`remoteEntry.js`** — the entry file that Module Federation generates for each microfrontend during build. The shell downloads this file to learn what the microfrontend exposes and to load its code.
- **Manifest** — a JSON file we define ourselves. It lists all microfrontends: name, URL of its `remoteEntry.js`, route, sidebar label. The shell reads it at startup.
- **Singleton (in Module Federation)** — a shared library configured so that exactly one copy of it is loaded on the page, and the shell and all microfrontends use that same copy.
- **Standalone mode** — running one microfrontend on its own local dev server, without the shell, for development.

## 2. Summary

We are building a Backoffice application that consists of a shell and independently deployed microfrontends. Two teams own one microfrontend each: **User Management** and **Order Management**. Teams deploy on their own schedule without touching the shell or each other. Adding a future third team requires only a new entry in the manifest — no shell code changes.

This is a demo project. Its purpose is to demonstrate the architecture. Simplifications made because of that are marked explicitly.

## 3. Goals and non-goals

**Goals**

- A team can deploy its microfrontend without rebuilding or redeploying anything else.
- The app looks and behaves as one product: one login, one navigation, one visual style.
- Adding a new team is a configuration change, not shell development.

**Out of scope for the demo** (would be required in production):

- Testing strategy (especially end-to-end tests across the shell and microfrontends)
- Error monitoring (e.g. Sentry with a tag identifying which microfrontend an error came from)
- A real authentication server. The API is mocked in the browser with MSW (Mock Service Worker — a library that intercepts HTTP requests and returns fake responses).

## 4. Tech stack

| Layer             | Choice                                                 | Why                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Composition       | Module Federation 2.0                                  | Loads microfrontends at page load in the browser (see §1), which is what enables independent deploys. Version 2.0 also generates TypeScript types for code exposed by microfrontends, so cross-MF calls are type-checked.                                                                                                                                                                                                   |
| Bundler           | Rspack                                                 | Module Federation 2.0 is developed by the same team as Rspack, so support is first-class and new MF features arrive there first. Rspack uses the same configuration format as webpack, so existing webpack knowledge, documentation, and plugins apply. It is significantly faster than webpack (the project's own benchmarks claim around 10x; independent reports confirm large speedups, exact numbers vary by project). |
| UI framework      | React 19, used by the shell and by both microfrontends |                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Monorepo tool     | Nx                                                     | Generators that scaffold the Module Federation setup; local dev mode where only the microfrontend you are working on is compiled from source and the others are served as prebuilt static files (keeps local dev fast); lint rules that make imports across team boundaries a build error; `nx affected` in CI builds only projects impacted by a given change.                                                             |
| Routing           | React Router                                           | The shell owns the top-level routes (`/users/*`, `/orders/*`) and decides which microfrontend to load. Everything below the prefix is routed inside the microfrontend.                                                                                                                                                                                                                                                      |
| Client state      | Zustand                                                | Used for the shared session store and for each team's internal state. Chosen because a Zustand store does not depend on React context: it is a plain object in module scope, so it works even though the shell and microfrontends are rendered as separate React trees. (React context only flows within one tree, so context-based state managers break in this setup.)                                                    |
| Server data       | TanStack Query                                         | Each microfrontend creates its own QueryClient and fetches its own data. Caches are intentionally not shared between teams.                                                                                                                                                                                                                                                                                                 |
| Styling           | CSS Modules                                            | Class names are hashed per file at build time, so two teams defining `.card` can never conflict. No runtime cost.                                                                                                                                                                                                                                                                                                           |
| Component library | Radix UI (headless) + TanStack Table                   | See §8.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Hosting           | S3 + CDN                                               | Each application is a folder of static files. Deploying = uploading files to that application's folder.                                                                                                                                                                                                                                                                                                                     |

**Repository layout**

```
apps/
  shell/            # infra team
  user-mgmt/        # Team A microfrontend
  order-mgmt/       # Team B microfrontend
libs/
  ui/               # wrapped Radix components, styled with our tokens
  auth-session/     # session store + API client (§7)
  contracts/        # shared TypeScript types: User, events, mount props (§11)
```

## 5. Team boundaries

Microfrontends are split by business domain, not by page or technical layer.

- **Shell (infra team):** login screen, page frame (sidebar, header, footer), profile menu, notification center, loading and error handling around microfrontends (§12).
- **Team A — User Management** (`/users/*`): users table with filters and pagination, user detail page, activate/deactivate, role assignment.
- **Team B — Order Management** (`/orders/*`): orders table, order detail page, refund and cancel actions.

Nx lint rules forbid one team's code from importing another team's code. Teams may only import from `libs/*`.

## 6. How the shell finds microfrontends (the manifest)

The URLs of the microfrontends are **not** written into the shell's code or build configuration. Instead:

1. We keep a JSON file (the manifest) on S3:

```json
{
  "microfrontends": [
    {
      "name": "userMgmt",
      "entry": "https://cdn.example.com/user-mgmt/remoteEntry.js",
      "route": "/users",
      "navLabel": "Users"
    },
    {
      "name": "orderMgmt",
      "entry": "https://cdn.example.com/order-mgmt/remoteEntry.js",
      "route": "/orders",
      "navLabel": "Orders"
    }
  ]
}
```

2. When a user opens the app, the shell first downloads this file (one HTTP GET), then builds the sidebar from it and registers each microfrontend with the Module Federation runtime API (`registerRemotes()` from `@module-federation/runtime`).
3. When the user navigates to `/users`, the shell calls `loadRemote()`, the browser downloads that microfrontend's `remoteEntry.js` and code from S3, and the shell renders it in the content area.

Consequences:

- Adding a new microfrontend = the new team uploads its build to S3 and the infra team adds one entry to the manifest. The shell's code is not changed and the shell is not redeployed. (Example used throughout this document: a hypothetical future "Team C" owning an Audit Log microfrontend.)
- The sidebar is generated from the manifest, so a microfrontend that is not in the manifest has no menu item. There are no links pointing to something that does not exist.

## 7. Authentication

### What the user sees

A login form (email + password). In the demo, the form submits to a mocked endpoint (MSW) that accepts test credentials and returns a JWT and a user object `{ id, name, roles }`. In production the same form would submit to a real authentication server; nothing else in the design changes.

### Rules

1. The shell owns the whole login lifecycle: the login form, storing the token, refreshing it, logging out. Microfrontends contain no authentication code.
2. Microfrontends can read **who** is logged in (name, roles) but can never read the **token**.
3. Route guarding in the browser is a UX measure only. Real security is the API rejecting requests with invalid tokens. Hiding a page in the frontend does not protect the data behind it — all frontend code is publicly downloadable from S3 by anyone.

### Security limitation, stated upfront

The token is hidden from the teams' code, not from the browser. The token exists in JavaScript memory, so a successful XSS attack in any part of the app could intercept requests and steal it. What the design below protects against is teams' code accidentally or intentionally touching the token — not attackers. Standard XSS mitigations apply: CSP headers, no `dangerouslySetInnerHTML`, dependency audits.

### How it works

Everything lives in one shared library, `libs/auth-session`, loaded as a Module Federation singleton (one copy on the page, everyone uses the same instance). The library has two entry files:

```
libs/auth-session/
├── index.ts        # read-only API. This entry is shared with microfrontends.
└── internal.ts     # write API (_setSession, token refresh). NOT shared. Only the shell imports it.
```

Because `internal.ts` is not listed in the Module Federation `shared` configuration, the write API is simply not present in the code that microfrontends receive. A team cannot import it even deliberately.

```ts
// inside the library — a module-level variable, not exported at all
let token: string | null = null;

// internal.ts — imported only by the shell
export const _setSession = (t: string | null, u: User | null) => { ... };

// index.ts — imported by everyone
export const useSession = () => ...;           // React hook: { user, isAuthenticated }
export const session = { getUser, subscribe }; // same data for non-React code

// the API client is defined in the same library,
// so it can read the private `token` variable directly
export const api = createClient({
  getToken: () => token,
  onUnauthorized: () => refreshOrLogout(),
});
```

- The shell logs the user in and calls `_setSession(token, user)`.
- A microfrontend shows the user's name via `useSession()` and calls the backend via `api.get('/orders')`. The client attaches the `Authorization` header itself. Team code never sees the token — there is no import that would give access to it.
- Role-based UI works the same way: `useSession()` returns roles, a component renders the "Deactivate" button only for `admin`.

### Specific situations

- **Page reload.** The token lives in memory, so reloading the page loses it. On startup the shell restores the session before any microfrontend is mounted. In the demo this is a mocked "restore session" call. In production this would be a refresh token in an httpOnly cookie (a cookie that JavaScript cannot read; the browser attaches it to the restore request automatically).
- **Token expiry.** The API client receives a 401 response, calls the refresh flow, retries the request. If refresh fails, it clears the session and the shell redirects to the login screen. Microfrontends do not participate.
- **Standalone mode.** When a developer runs only their microfrontend locally (its own dev server, no shell), the dev entry point of that microfrontend fills the session store with a hardcoded fake user and token. The UI then works normally.

### Alternatives we rejected

- **Token in localStorage.** Any XSS can read localStorage and the stolen token survives page reloads. Widely documented as an anti-pattern for tokens.
- **Shell exports an auth module via Module Federation, microfrontends import from the shell.** This makes every microfrontend depend on the shell, so standalone mode stops working without mocking the shell.
- **Token in the TanStack Query cache.** The cache is asynchronous and can drop or refetch data on its own schedule. The API client needs synchronous, guaranteed access to the current token.
- **Shell passes the token into each microfrontend as a parameter when mounting it.** The token changes when it is refreshed, so the shell would have to notify every microfrontend on each refresh — which means implementing subscriptions, i.e. rebuilding the shared store, but with more steps.

## 8. Component library and visual consistency

Decision: do not build our own component library. Use a ready headless one.

- **Radix UI** for primitives: dropdowns, dialogs, tabs, tooltips, selects. Headless means the library provides behavior and accessibility but no visual styling — we style the components ourselves.
- **TanStack Table** for the users and orders tables (column definitions, sorting, pagination — again, no visual styling of its own).
- Styling: CSS Modules plus **design tokens** — a set of CSS variables (colors, spacing, font sizes) defined once in `libs/ui` and loaded by the shell. All teams style against these variables.
- `libs/ui` contains thin wrappers: a Radix dropdown already styled with our tokens, a preconfigured table, form controls. Teams import components from `libs/ui`, not from Radix directly.

Why this gives visual consistency: teams do not write their own buttons and dropdowns, and everything they import is styled from a single set of variables. `libs/ui` is imported as source code from the monorepo, so there is exactly one current version of every component — there is no mechanism by which a team could keep using an old copy.

Two styling rules, enforced with lint:

1. Only the shell may write global CSS (`body`, CSS resets, font loading). Microfrontends may only use CSS Modules.
2. Colors and spacing come from the token variables, not from hardcoded values.

## 9. State management

Three kinds of state, handled differently:

| Kind                 | Examples                                       | Where it lives                                                                                                 |
| -------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Internal to one team | table filters, form inputs, open/closed panels | A Zustand store inside that microfrontend. Other teams cannot access it. This covers roughly 90% of all state. |
| Session              | current user, roles                            | The shared `auth-session` singleton (§7). Written by the shell, read by everyone.                              |
| Server data          | users list, orders list                        | TanStack Query inside each microfrontend. Not client state at all — it is a cache of API responses.            |

Rule: the shared store contains the session and nothing else. If a team wants to put its feature's state into the shared store, that state belongs inside their microfrontend instead. Keeping the shared surface minimal is deliberate: every field two teams both depend on couples their releases to each other, which is the thing this architecture exists to avoid. The rule is enforced by code review on `libs/auth-session` (the folder is owned by the infra team via CODEOWNERS).

## 10. Communication between microfrontends

Preferred mechanisms, in order:

**1. The URL.** The shell owns the router. If the Orders microfrontend needs to show a specific user, it navigates to `/users/42` — and the Users microfrontend opens that user because the user id is in the URL. No direct connection between the two teams' code is needed, and any screen can be linked to directly (the URL fully describes it, so it survives reload and can be shared).

**2. Events.** For notifications of the form "X just happened", we use browser CustomEvents with typed names and payloads. Event names and payload types are declared in `libs/contracts` (§11):

```ts
// libs/contracts/events.ts
export type AppEvents = {
  'user:deactivated': { userId: string; userName: string; by: string };
  'notifications:new': { message: string };
};

// libs/contracts/event-bus.ts — a ~15-line typed wrapper over CustomEvent
export function emit<K extends keyof AppEvents>(type: K, detail: AppEvents[K]) {
  window.dispatchEvent(new CustomEvent(type, { detail }));
}

export function on<K extends keyof AppEvents>(
  type: K,
  handler: (detail: AppEvents[K]) => void,
): () => void {
  const listener = (e: Event) => handler((e as CustomEvent).detail);
  window.addEventListener(type, listener);
  return () => window.removeEventListener(type, listener);
}
```

**3. Parameters at mount.** The shell passes static configuration (e.g. the base route) into a microfrontend when mounting it. Suitable for values that do not change while the app is running.

We do **not** add shared state as a communication mechanism beyond the session store (§9).

### Reference example: deactivating a user

Team A deactivates a user. Two other parts of the app react — neither of them known to Team A.

Producer (Team A, User Management):

```ts
// apps/user-mgmt/src/features/user-detail/useDeactivateUser.ts
const deactivate = useMutation({
  mutationFn: (u: User) => api.post(`/users/${u.id}/deactivate`),
  onSuccess: (_, u) => {
    emit('user:deactivated', { userId: u.id, userName: u.name, by: currentUser.name });
  },
});
```

Consumer 1 (shell — notification center in the header):

```tsx
// apps/shell/src/notification-center/useNotifications.ts
useEffect(
  () =>
    on('user:deactivated', ({ userName, by }) =>
      addNotification(`User ${userName} was deactivated by ${by}`),
    ),
  [],
);
```

Consumer 2 (Team B, Order Management — refreshes its own data):

```ts
// apps/order-mgmt/src/orders-list/useOrderEvents.ts
useEffect(
  () =>
    on('user:deactivated', ({ userId }) =>
      queryClient.invalidateQueries({ queryKey: ['orders', { userId }] }),
    ),
  [],
);
```

Properties of this setup:

- Team A does not import anything from the shell or Team B, and does not know who is listening.
- A future Audit Log microfrontend can subscribe to any events without changes anywhere else.
- The event name and payload are TypeScript types. If Team A renames `userName` to `name`, the code of both consumers stops compiling, and CI (which builds all affected projects on every pull request) blocks the merge. A mismatch between producer and consumer cannot reach production unnoticed.

## 11. Shared types (`libs/contracts`)

A library containing only TypeScript types plus the event-bus wrapper above: `User`, `Role`, `AppEvents`, mount parameters. Types disappear at compile time, so this library does not even need to be in the Module Federation `shared` list.

Rules:

- Changes that only add things (a new event, a new optional field) can be merged normally.
- Changes that modify or remove existing types are breaking. They require a transition period: the old and the new form exist side by side for one release, consumers migrate, then the old form is deleted.
- The folder is listed in CODEOWNERS so that a change to a contract requires approval from every team that uses it.

## 12. When a microfrontend fails to load or crashes

The shell wraps the place where each microfrontend renders in two standard React components: `Suspense` (shows a loading skeleton while the code downloads) and an error boundary (a component that catches render errors in its children and shows a fallback instead of crashing the page):

```tsx
<ErrorBoundary fallback={<MicrofrontendFallback name="order-mgmt" onRetry={reload} />}>
  <Suspense fallback={<Skeleton />}>
    <OrderMgmt />
  </Suspense>
</ErrorBoundary>
```

Behavior:

- The microfrontend's files fail to download (S3 outage, broken deploy, wrong URL in the manifest) → the content area shows "This section is temporarily unavailable" with a retry button. The sidebar, header, and every other microfrontend keep working. One team's broken deploy must never take down the whole application.
- The microfrontend loads but throws during rendering → same fallback, same isolation.

## 13. Shared dependencies

The Module Federation `shared` configuration, complete:

```ts
shared: {
  react:                 { singleton: true, strictVersion: true },
  'react-dom':           { singleton: true, strictVersion: true },
  'react-router-dom':    { singleton: true, strictVersion: true },
  '@myorg/auth-session': { singleton: true, strictVersion: true }, // its index.ts only, see §7
}
```

What the flags mean:

- `singleton: true` — load exactly one copy of the library for the whole page; shell and microfrontends all use that copy.
- `strictVersion: true` — if the shell and a microfrontend were built against different versions of the library, fail immediately at load with a clear error, instead of silently loading a second copy.

Which libraries must be singletons: those that break when the page has two copies of them.

- Two copies of React → hooks and context stop working. React requires a single copy per page.
- Two copies of the router → two routing contexts; links from one microfrontend don't work in another.
- Two copies of `auth-session` → two separate `token` variables; the shell writes the token into one copy while microfrontends read the other and see `null`.

Everything else — TanStack Query, Zustand, Radix, utilities — is deliberately **not** shared. Each microfrontend bundles its own copy. Two copies of these on the page are harmless, and not sharing them means teams can upgrade these libraries independently. Reducing total bundle size is not a sufficient reason to add a library to `shared`, because every shared library couples all teams' upgrade schedules.

In our monorepo all projects already resolve dependencies from one lockfile, so version mismatches should not occur in the first place; `strictVersion` exists to turn a mistake (e.g. a misconfigured build) into a loud startup error instead of incorrect behavior in production.

## 14. CI/CD

- **On every pull request:** `nx affected` determines which projects the change impacts and runs lint, type checking, and build for those projects only. A change in `libs/contracts` automatically triggers builds of every microfrontend and the shell, which is what makes contract breaks visible at PR time (§10).
- **On merge to main:** the pipeline deploys each affected application to its own S3 folder (`/user-mgmt/`, `/order-mgmt/`, `/shell/`). All files except `remoteEntry.js` have content hashes in their names and are cached forever; `remoteEntry.js` is served with a short cache lifetime so new deploys are picked up quickly.
- **Deploying a microfrontend** = its files appear in its S3 folder. Nothing else changes; users get the new version on next page load.
- **Adding a new microfrontend** = its team uploads the build, the infra team adds the manifest entry (manifest changes go through review).
- **The shell** is deployed by the infra team only.
- **Rollback** of a broken microfrontend deploy: keep previous builds in versioned folders (e.g. `/order-mgmt/v41/`), and change the `entry` URL in the manifest back to the last good version. No rebuild needed.

## 15. Demo application

"Backoffice" — an internal admin tool. About 6 screens, 2 microfrontends.

```
┌──────────────────────────────────────────────────┐
│ Header: logo · env badge · alerts · profile      │ ← shell
├──────────┬───────────────────────────────────────┤
│ Sidebar  │  content area                         │
│  Users   │  /users/*   → user-mgmt  (Team A)     │
│  Orders  │  /orders/*  → order-mgmt (Team B)     │
└──────────┴───────────────────────────────────────┘
```

Demo walkthrough:

1. **Login** — shell shows the login form, session store is filled, sidebar is built from the manifest.
2. **Roles** — log in as `admin`: deactivate and refund buttons are visible. Log in as `viewer`: the same screens are read-only. Same microfrontend code; the difference comes from `useSession()`.
3. **Communication** — deactivate a user in `/users`: a notification appears in the shell's header, and the orders list marks that user's orders. One event, two independent consumers (§10).
4. **Failure isolation** — put a wrong URL for `order-mgmt` into the manifest: Users and the shell keep working; the Orders area shows the fallback with a retry button (§12).
5. **Adding a team** — walk through what onboarding a third microfrontend (Audit Log) would take: upload a build to S3, add a manifest entry. Show that the shell's repository has zero changes.

All API endpoints are mocked with MSW; each microfrontend defines its own mock handlers. The login endpoint issues a fake JWT.

## 16. Risks

Taken from documented production experience with microfrontends (public post-mortems, practitioner threads, conference talks). For each: what went wrong for others, and what in this design addresses it.

| Reported problem                                                                                                | Our answer                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Each microfrontend brought its own repo, pipeline, and deploy config; maintenance overhead grew with every team | One monorepo, one CI setup; pipelines don't multiply per team                                                                                                                      |
| Teams drifted to different versions of React and shared libraries; debugging across versions                    | One lockfile in the monorepo; `singleton` + `strictVersion` at load (§13)                                                                                                          |
| The container app and the microfrontends disagreed about configuration and interfaces; frequent production bugs | `libs/contracts`: interface changes fail the build of every consumer at PR time (§10, §11)                                                                                         |
| A microfrontend failing to load broke the whole page                                                            | Error boundary + fallback around every microfrontend (§12)                                                                                                                         |
| Visual style drifted between teams                                                                              | No per-team components: shared `libs/ui` on shared tokens (§8)                                                                                                                     |
| Running the whole system locally was too heavy                                                                  | Nx dev mode: only your microfrontend is compiled from source, the rest are prebuilt static files                                                                                   |
| End-to-end testing across container + microfrontends is hard                                                    | Not solved — explicitly out of scope for the demo, required before production                                                                                                      |
| Microfrontends adopted for organizational problems they cannot fix                                              | Stated adoption criterion: this architecture pays off with multiple teams and clear domain boundaries; below that, a monolith with enforced module boundaries is the better choice |

## 17. Alternatives considered

- **Monolith in a monorepo with strict module boundaries.** Same developer experience, simpler setup, but one build and one deploy for everyone — a team cannot release independently. This is the right choice for small teams; rejected here because independent deploys are the core requirement.
- **Separate repositories per team (polyrepo).** Maximum team autonomy, but shared code must be distributed as versioned packages, and version drift between repos is the dominant theme in documented failures. Rejected.
- **iframes.** Strong isolation, but poor integration: separate browsing contexts make shared navigation, modals, and consistent layout hard. Rejected.
- **single-spa.** An older microfrontend framework; Module Federation 2.0 covers the same needs with current tooling. Rejected.
- **Composition at build time (each team publishes an npm package, the shell imports them).** Every team release requires rebuilding and redeploying the shell — deploys are not independent. Rejected.
