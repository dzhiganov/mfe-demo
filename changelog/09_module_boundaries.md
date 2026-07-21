# 09 — Boundaries

1. Teams can no longer import each other's code, or the shell's — it's now a lint error  - `@nx/enforce-module-boundaries`.  So `users` and `orders` may only import from libs/* (shared) — never from each other, and never from the shell. The shell can't reach into `users/orders` source either.
2. Only the shell is allowed to write global CSS; a microfrontend importing a plain `.css` file also fails lint now.
3. `nx affected` now actually works for the shared libs too, since they're registered as Nx projects.
