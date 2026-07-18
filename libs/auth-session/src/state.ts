import type { User } from '@advancedfrontend/contracts';

type Listener = () => void;

// Module-scope variables, not exported directly — this is the actual
// singleton state. Only `internal.ts` may mutate it; `index.ts` only reads
// `user`, and never exposes `token` at all (RFC §7).
let token: string | null = null;
let currentUser: User | null = null;
const listeners = new Set<Listener>();

export function getToken() {
  return token;
}

export function getUser() {
  return currentUser;
}

export function setSession(nextToken: string | null, nextUser: User | null) {
  token = nextToken;
  currentUser = nextUser;
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
