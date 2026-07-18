# 02 — Users and orders apps

1. Added the two team microfrontends. Right now each just shows its own hello page when run standalone (Users on port 4201, Orders on 4202). 
2. Along the way we renamed the apps from the RFC's suggested `user-mgmt`/`order-mgmt` to plain `users`/`orders` — naming only, nothing architectural. 
3. We also hit a problem where a fresh `pnpm install` pulled the newest TypeScript version that broke the type-generation tooling, so we came back to the latest stable 5.x line.
