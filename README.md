<div align="center">

# Microfrontend Backoffice Demo

[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Module Federation 2.0](https://img.shields.io/badge/Module%20Federation-2.0-5C2D91)](https://module-federation.io)
[![Rspack](https://img.shields.io/badge/Rspack-bundler-FF6533?logo=rspack&logoColor=white)](https://rspack.rs)
[![Nx](https://img.shields.io/badge/Nx-monorepo-143055?logo=nx&logoColor=white)](https://nx.dev)
[![pnpm](https://img.shields.io/badge/pnpm-workspace-F69220?logo=pnpm&logoColor=white)](https://pnpm.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

</div>

A working demo of a microfrontend architecture: a **shell** application and
independently deployed **microfrontends**, composed at runtime with Module
Federation 2.0. The demo covers cross-app events, failure isolation, and
lint-enforced module boundaries.

![Demo: login as admin, browse Users, deactivate a user, see the notification, Orders, and the Audit Log entry](docs/demo.gif)

## Documentation

| Doc                                                                                           | Contents                                   |
| --------------------------------------------------------------------------------------------- | ------------------------------------------ |
| [Architecture overview](https://claude.ai/code/artifact/577c3fc6-e4ea-4a7d-ad04-250bf7459747) | High-level architecture diagram and notes  |
| [`docs/rfc.md`](docs/rfc.md)                                                                  | Design RFC                                 |
| [`docs/plan.md`](docs/plan.md)                                                                | Build order                                |
| [`docs/logs.md`](docs/logs.md)                                                                | Development log                            |
| [`changelog/`](changelog/index.md)                                                            | Numbered build history, one entry per step |

## Architecture

```mermaid
graph TD
  U["User in the browser"] --> S

  subgraph shellbox ["Shell — owns the page"]
    S["Header, sidebar, routing, login screen"]
  end

  S -.->|"loaded when you open its route"| A
  S -.-> B
  S -.-> C

  subgraph teams ["Microfrontends — one team each"]
    A["Users · port 4201"]
    B["Orders · port 4202"]
    C["Audit Log · port 4203"]
  end

  subgraph libs ["Shared libraries"]
    L1["contracts · types and event bus"]
    L2["ui · tokens, Button, Tooltip"]
    L3["auth-session · who is logged in"]
  end

  S --> libs
  A --> libs
  B --> libs
  C --> libs
```

The shell is the only thing loaded at first — everything else arrives later.

The shell loads each microfrontend at runtime based on
`apps/shell/public/manifest.json`; there is no build-time coupling between
apps. Microfrontends do not import each other's code — they communicate
through events on a shared event bus.

## Stack

- **pnpm** monorepo, managed by **Nx**
- **Rspack** bundler + **Module Federation 2.0**
- **React 19**

Everything runs locally — each app on its own dev port. No cloud infra.

## Getting started

Prerequisites: Node.js 22+ and pnpm.

```bash
pnpm install
pnpm dev   # runs shell + users + orders + audit-log together
```

Then open `http://localhost:4200`. Log in with one of the test accounts
(auth is mocked — there is no real backend):

| Account              | Password   | Role                       |
| -------------------- | ---------- | -------------------------- |
| `admin@example.com`  | `password` | admin — full actions       |
| `viewer@example.com` | `password` | viewer — read-only screens |

The sidebar is built from `apps/shell/public/manifest.json`; clicking a link
loads that microfrontend into the content area at runtime.

To run a single app standalone (without the shell):

| Command          | URL                     | App                |
| ---------------- | ----------------------- | ------------------ |
| `pnpm shell`     | `http://localhost:4200` | Container app      |
| `pnpm users`     | `http://localhost:4201` | Users (Team A)     |
| `pnpm orders`    | `http://localhost:4202` | Orders (Team B)    |
| `pnpm audit-log` | `http://localhost:4203` | Audit Log (Team C) |

## Feature walkthrough

**Roles.** Users and Orders both have a table (search, status filter,
pagination) and a detail page. The admin role sees action buttons
(deactivate a user, refund/cancel an order); the viewer role sees the same
screens read-only.

**Cross-app events.** Deactivating a user (as admin) publishes a
`user.deactivated` event on the shared event bus. The shell shows a
notification in the header, Orders refetches its data, and Audit Log appends
the event to its log. No microfrontend imports another's code; each one
subscribes to the event independently.

**Failure isolation.** To simulate a broken deploy, edit
`apps/shell/public/manifest.json` and change the `entry` URL for `orders` to
an invalid value. Orders renders a "temporarily unavailable" fallback with a
Retry button, while the shell, sidebar, header, and the other microfrontends
continue to work. A failing remote cannot take down the rest of the
application.

## Repository layout

```
apps/
  shell/       # container: page frame, login, loads microfrontends
  users/       # Team A microfrontend
  orders/      # Team B microfrontend
  audit-log/   # Team C microfrontend: log of cross-app events
libs/
  contracts/     # shared types + the event-bus wrapper
  ui/            # design tokens + Radix-wrapped components
  auth-session/  # session store, shared as a Module Federation singleton
```

The libraries in `libs/` are not separate packages — each app imports them
via path aliases (`@advancedfrontend/contracts`, `@advancedfrontend/ui`,
`@advancedfrontend/auth-session`) that resolve to the same source files.

## Module boundaries and linting

```bash
pnpm nx lint users        # or orders, shell, audit-log, ui, contracts, auth-session
pnpm nx run-many --target=lint --all
pnpm nx show projects --affected   # only the projects touched by your changes
```

Two boundary rules are enforced as lint errors:

- Microfrontends cannot import from each other or from the shell — only from
  `libs/*` (`@nx/enforce-module-boundaries`).
- Microfrontends cannot import plain global CSS, only CSS Modules (a scoped
  `no-restricted-imports` rule).

## Formatting

```bash
pnpm format         # prettier --write
pnpm format:check
```

## License

[MIT](LICENSE)
