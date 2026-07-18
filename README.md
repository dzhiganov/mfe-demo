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
pnpm shell    # http://localhost:4200 — container app
pnpm users    # http://localhost:4201 — Team A, standalone
pnpm orders   # http://localhost:4202 — Team B, standalone
```

Each can run on its own — the shell doesn't yet load the microfrontends
(that's wired up in a later step).

## Layout

```
apps/
  shell/    # container: page frame, login, loads microfrontends
  users/    # Team A microfrontend
  orders/   # Team B microfrontend
libs/       # shared code (added in later steps)
```
