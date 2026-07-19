# 08 — Failure isolation

1. Every microfrontend mount point in the shell now has a error boundary + loading state. If a microfrontend fails to load or crashes, you see "This section is temporarily unavailable" with a Retry button instead of a broken page.
3. Along the way, testing this for real (not just the happy path) turned up three bugs, all fixed:
  - The shell's startup was loading all microfrontends' mock data in a way that failed *entirely* if even one was broken — a single bad manifest entry could stop the whole app from booting, before any error boundary could help.
  - Switching from the broken microfrontend to a working one kept showing the *old* error message — React was reusing the same component slot across routes.
  - The Retry button didn't actually retry — Module Federation keeps its own hidden cache of failed loads that needed clearing too.
