# 05 — Added login screen and fake authentication

- Login screen — email + password, pre-filled with a working test account.
- Mocked backend via MSW: POST /login checks credentials against two test accounts (admin@example.com → admin, viewer@example.com → viewer) and returns a fake token + user.
- The app is now gated on login — shell shows the login form until a user is signed in.
- Logout link that clears the session.
- Session survives a real page reload — solved with a workaround* since MSW can't fake real httpOnly cookies.

* The shell stores just the logged-in user's identity (not the token) in sessionStorage, purely so the mocked "restore session" call knows who to reissue a token for — the token itself still only ever lives in memory, never touching any persistent storage.
