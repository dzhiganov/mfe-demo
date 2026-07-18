# Microfrontend Backoffice Demo

A demo of a microfrontend architecture: one **shell** application plus independently
deployed **microfrontends**, composed at runtime with Module Federation 2.0.

Full design: [`docs/rfc.md`](docs/rfc.md).
Build order (frozen): [`PLAN.md`](PLAN.md).
What actually happened, step by step: [`LOGS.md`](LOGS.md).

## Stack

- **pnpm** monorepo, managed by **Nx**
- **Rspack** bundler + **Module Federation 2.0**
- **React 19**

Everything runs locally — each app on its own dev port. No cloud infra.

## Getting started

```bash
pnpm install
pnpm nx serve shell
```

Then open the URL printed in the terminal.

## Layout

```
apps/
  shell/        # container: page frame, login, loads microfrontends
libs/           # shared code (added in later steps)
```
