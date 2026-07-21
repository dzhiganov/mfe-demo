# Microfrontend Backoffice Demo

A demo of a microfrontend architecture: one **shell** application plus independently
deployed **microfrontends**, composed at runtime with Module Federation 2.0.

Full design: [`docs/rfc.md`](docs/rfc.md).
Build order (frozen): [`PLAN.md`](PLAN.md).
What actually happened, step by step: [`docs/logs.md`](docs/logs.md).

## Stack

- **pnpm** monorepo, managed by **Nx**
- **Rspack** bundler + **Module Federation 2.0**
- **React 19**

Everything runs locally — each app on its own dev port. No cloud infra.

## Getting started

```bash
pnpm install
pnpm dev   # runs shell + users + orders together
```

Then open `http://localhost:4200`. Log in with one of the test accounts
(auth is mocked — there's no real backend):

- `admin@example.com` / `password` — admin role
- `viewer@example.com` / `password` — viewer role

The sidebar is built from `apps/shell/public/manifest.json`, and clicking
a link loads that microfrontend into the content area at runtime.

Both sections have a working table (search, status filter, pagination) and
a detail page. Log in as admin to see the action buttons (deactivate a
user, refund/cancel an order); log in as viewer to see the same screens
read-only.

Deactivating a user (as admin) is a small cross-team demo on its own:
a notification appears in the header, and Orders refreshes its own data —
neither team's code imports the other, they just react to the same event.

Try breaking a microfrontend on purpose: edit
`apps/shell/public/manifest.json` and change `orders`' `entry` to a wrong
URL. Orders shows a "temporarily unavailable" fallback with a Retry
button, while the shell, sidebar, header, and Users keep working
completely normally — one team's broken deploy can't take the app down.

To run one app on its own instead (e.g. while developing just one
microfrontend, with no shell involved — standalone mode):

```bash
pnpm shell    # http://localhost:4200 — container app
pnpm users    # http://localhost:4201 — Team A, standalone
pnpm orders   # http://localhost:4202 — Team B, standalone
```

## Layout

```
apps/
  shell/    # container: page frame, login, loads microfrontends
  users/    # Team A microfrontend
  orders/   # Team B microfrontend
libs/
  contracts/     # shared types + the event-bus wrapper
  ui/            # design tokens + Radix-wrapped components
  auth-session/  # session store, shared as a Module Federation singleton
```

The libraries in `libs/` aren't separate packages — they're imported by
each app via a path alias (`@advancedfrontend/contracts`, `@advancedfrontend/ui`,
`@advancedfrontend/auth-session`), same source file every time.

## Enforced, not just documented

```bash
pnpm nx lint users        # or orders, shell, ui, contracts, auth-session
pnpm nx run-many --target=lint --all
pnpm nx show projects --affected   # only the projects touched by your changes
```

`users` and `orders` can't import each other's source, or the shell's —
only from `libs/*` — and can't import plain global CSS, only CSS Modules.
Both are real lint errors (`@nx/enforce-module-boundaries` and a scoped
`no-restricted-imports` rule), not just written down in the RFC.
