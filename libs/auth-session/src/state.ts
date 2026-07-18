import type { User } from '@advancedfrontend/contracts';

type Listener = () => void;

// Module-scope variable, not exported directly — this is the actual
// singleton state. Only `internal.ts` may mutate it; `index.ts` only reads.
let currentUser: User | null = null;
const listeners = new Set<Listener>();

export function getUser() {
  return currentUser;
}

export function setUser(nextUser: User | null) {
  currentUser = nextUser;
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
