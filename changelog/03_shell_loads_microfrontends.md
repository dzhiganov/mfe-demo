# 03 — Shell loads microfrontends through the manifest

1. The Shell App now actually loads MFs at runtime — it reads a local manifest file listing each microfrontend's name, route and remote URL, builds its sidebar from that, and dynamically fetches and mounts whichever one a user navigates to.
2. We also added a single `pnpm dev` command to run the shell and both MFs together.
