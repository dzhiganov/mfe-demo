# 10 — Adding a new app, fix a bug with parallel runnung

1. Added a third microfrontend, Audit Log (Team C).
2. Audit Log listens for the same "user deactivated" event Orders already reacts to, and shows a running log.
4. Fixed `npm run dev`: it now only started 3 of the 4 apps, because Nx's `--parallel` defaults to 3 concurrent tasks. Made it explicit (`--parallel=4`) so all four dev servers actually start.
