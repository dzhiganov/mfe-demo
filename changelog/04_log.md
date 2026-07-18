# 03 — Added shared libs (auth, contracts and UI-kit)

1. Added 3 new libs
  - libs/contracts — shared types (User, Role) + the typed event-bus helper.
  - libs/ui — design tokens (CSS variables) + a Button and a Radix-wrapped Tooltip.
  - libs/auth-session — the session store, includes a read-only part (useSession(), usable by microfrontends) and a write-only part (_setSession, usable only by the shell).

2. Along the way: fixed a Module Federation type-generation bug, and renamed the library scope from the RFC's placeholder @myorg to @advancedfrontend.
