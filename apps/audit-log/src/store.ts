import { on } from '@advancedfrontend/contracts';

export type AuditEntry = { id: string; message: string; at: string };

// Module-scope, not inside a React effect: Root only mounts while the
// /audit-log route is active, so a listener registered in Root's useEffect
// would miss any event fired while a different microfrontend is showing —
// exactly the demo scenario this team exists for (deactivate a user from
// Users, then check Audit Log). Same fix as step 7's Orders cache
// invalidation, which hit the identical problem.
const entries: AuditEntry[] = [];
const listeners = new Set<() => void>();

on('user:deactivated', ({ userName, by }) => {
  entries.unshift({
    id: `${Date.now()}`,
    message: `User ${userName} was deactivated by ${by}`,
    at: new Date().toLocaleTimeString(),
  });
  listeners.forEach((listener) => listener());
});

export function getEntries() {
  return entries;
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
