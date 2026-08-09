<div align="center">

# 🧩 Microfrontend Backoffice Demo

**One shell. Independent microfrontends. Composed at runtime.**

[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Module Federation 2.0](https://img.shields.io/badge/Module%20Federation-2.0-5C2D91)](https://module-federation.io)
[![Rspack](https://img.shields.io/badge/Rspack-bundler-FF6533?logo=rspack&logoColor=white)](https://rspack.rs)
[![Nx](https://img.shields.io/badge/Nx-monorepo-143055?logo=nx&logoColor=white)](https://nx.dev)
[![pnpm](https://img.shields.io/badge/pnpm-workspace-F69220?logo=pnpm&logoColor=white)](https://pnpm.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

</div>

A runnable demo of a microfrontend architecture: one **shell** application plus
independently deployed **microfrontends**, composed at runtime with Module
Federation 2.0. It's for anyone who wants to see this architecture actually
working — cross-app events, failure isolation, enforced module boundaries —
instead of just reading about it.

## 📚 Documentation

| Doc                                                                                              | What's inside                              |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------ |
| 📐 [Architecture overview](https://claude.ai/code/artifact/577c3fc6-e4ea-4a7d-ad04-250bf7459747) | The big picture, visualized                |
| 📄 [`docs/rfc.md`](docs/rfc.md)                                                                  | Full design RFC                            |
| 🗺️ [`docs/plan.md`](docs/plan.md)                                                                | Build order (frozen)                       |
| 📝 [`docs/logs.md`](docs/logs.md)                                                                | What actually happened, step by step       |
| 📜 [`changelog/`](changelog/index.md)                                                            | Numbered build history, one entry per step |

## 🏗️ How it fits together

```mermaid
graph TB
    subgraph Shell["🐚 Shell (container) — :4200"]
        M["manifest.json<br/>(sidebar + remote entries)"]
    end
    U["👥 Users<br/>Team A — :4201"]
    O["📦 Orders<br/>Team B — :4202"]
    A["🧾 Audit Log<br/>Team C — :4203"]
    subgraph Libs["libs/ (shared via path aliases)"]
        C["contracts<br/>types + event bus"]
        UI["ui<br/>tokens + components"]
        S["auth-session<br/>MF singleton"]
    end

    Shell -- "loads at runtime" --> U & O & A
    U & O & A --> C & UI & S
    U -. "user.deactivated event" .-> O
    U -. "user.deactivated event" .-> A
```

Each microfrontend is loaded by the shell **at runtime** from
`apps/shell/public/manifest.json` — no build-time coupling. The teams never
import each other's code; they communicate through events on a shared bus.

## ⚡ Stack

- **pnpm** monorepo, managed by **Nx**
- **Rspack** bundler + **Module Federation 2.0**
- **React 19**

Everything runs locally — each app on its own dev port. No cloud infra.

## 🚀 Getting started

> **Prerequisites:** Node.js 22+ and pnpm.

```bash
pnpm install
pnpm dev   # runs shell + users + orders + audit-log together
```

Then open `http://localhost:4200`. Log in with one of the test accounts
(auth is mocked — there's no real backend):

| Account              | Password   | Role                          |
| -------------------- | ---------- | ----------------------------- |
| `admin@example.com`  | `password` | 🔑 admin — full actions       |
| `viewer@example.com` | `password` | 👀 viewer — read-only screens |

The sidebar is built from `apps/shell/public/manifest.json`, and clicking
a link loads that microfrontend into the content area at runtime.

Want to run just one app (standalone mode, no shell involved)?

| Command          | URL                     | App                   |
| ---------------- | ----------------------- | --------------------- |
| `pnpm shell`     | `http://localhost:4200` | 🐚 Container app      |
| `pnpm users`     | `http://localhost:4201` | 👥 Users (Team A)     |
| `pnpm orders`    | `http://localhost:4202` | 📦 Orders (Team B)    |
| `pnpm audit-log` | `http://localhost:4203` | 🧾 Audit Log (Team C) |

## 🎮 What to try

**🔑 Roles.** Users and Orders both have a working table (search, status
filter, pagination) and a detail page. Log in as admin to see the action
buttons (deactivate a user, refund/cancel an order); log in as viewer to
see the same screens read-only.

**📡 Cross-team events.** Deactivate a user (as admin): a notification
appears in the header, Orders refreshes its own data, and Audit Log
records the event in its running log. None of these teams' code imports
another's — they just react to the same event on a shared event bus.

**💥 Failure isolation.** Break a microfrontend on purpose: edit
`apps/shell/public/manifest.json` and change `orders`' `entry` to a wrong
URL. Orders shows a "temporarily unavailable" fallback with a Retry
button, while the shell, sidebar, header, and the other microfrontends
keep working completely normally — one team's broken deploy can't take
the app down.

## 🗂️ Layout

```
apps/
  shell/       # container: page frame, login, loads microfrontends
  users/       # Team A microfrontend
  orders/      # Team B microfrontend
  audit-log/   # Team C microfrontend: running log of cross-app events
libs/
  contracts/     # shared types + the event-bus wrapper
  ui/            # design tokens + Radix-wrapped components
  auth-session/  # session store, shared as a Module Federation singleton
```

The libraries in `libs/` aren't separate packages — they're imported by
each app via a path alias (`@advancedfrontend/contracts`, `@advancedfrontend/ui`,
`@advancedfrontend/auth-session`), same source file every time.

## 🛡️ Enforced, not just documented

```bash
pnpm nx lint users        # or orders, shell, audit-log, ui, contracts, auth-session
pnpm nx run-many --target=lint --all
pnpm nx show projects --affected   # only the projects touched by your changes
```

The microfrontends can't import each other's source, or the shell's —
only from `libs/*` — and can't import plain global CSS, only CSS Modules.
Both are real lint errors (`@nx/enforce-module-boundaries` and a scoped
`no-restricted-imports` rule), not just written down in the RFC.

## 🧹 Formatting

```bash
pnpm format         # prettier --write
pnpm format:check
```

## 📄 License

[MIT](LICENSE)
